// challenge-admin (Module 3, Azim): the portal's Challenges page asks this function, never the
// database, to make a challenge live — and to draft a variant with AI. Admins only.
//
//   { action: "prove", challengeId }   runs the proof (_shared/grade/prove.mts: its answer scores
//                                       100, its starting code fails / a full rubric). Proven →
//                                       status live (the service role: an admin can't set it).
//   { action: "suggest", challengeId } Gemini drafts a variant in the same mode; it is saved as a
//                                       draft for the admin to read, edit and prove (Azim, 2 Dec:
//                                       "an admin checks them before they go live").
//
// Deploy: `supabase functions deploy challenge-admin` · needs GEMINI_API_KEY for suggest only.
import { createClient } from "@supabase/supabase-js";

import type { AnswerKey, ChallengeForGrading } from "../_shared/grade/index.mts";
import { geminiModels } from "../_shared/gemini.mts";
import { proveChallenge } from "../_shared/grade/prove.mts";
import { suggestVariant, type Variant } from "./suggest.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const refuse = (status: number, error: string) => reply({ error }, status);

type Row = ChallengeForGrading & { skill_id: string; kind: string; title: string; minutes: number; status: string };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return refuse(405, "Use POST.");

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return refuse(500, "This function isn't set up on the server.");

  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return refuse(401, "Sign in first.");
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: who } = await db.auth.getUser(token);
  if (!who?.user) return refuse(401, "Your session has ended. Sign in again.");
  const { data: me } = await db.from("profiles").select("role, status").eq("id", who.user.id).maybeSingle();
  if (me?.role !== "admin" || me.status !== "active") return refuse(403, "Only an admin manages challenges.");

  let action: unknown;
  let challengeId: unknown;
  try {
    ({ action, challengeId } = await req.json());
  } catch {
    return refuse(400, "Send { action, challengeId }.");
  }
  if (typeof challengeId !== "string" || (action !== "prove" && action !== "suggest")) return refuse(400, "Send { action: prove | suggest, challengeId }.");

  const { data: challenge, error } = await db
    .from("challenges")
    .select("id, skill_id, kind, mode, language, title, task, code, options, minutes, status")
    .eq("id", challengeId)
    .maybeSingle<Row>();
  if (error) return refuse(500, error.message);
  if (!challenge) return refuse(404, "There is no such challenge.");
  const { data: key } = await db
    .from("challenge_keys")
    .select("tests, setup_sql, solution, ordered, bug_line, fix_option, hint, rubric")
    .eq("challenge_id", challengeId)
    .maybeSingle<AnswerKey>();
  if (!key) return refuse(409, "Add its answer key first.");

  if (action === "prove") {
    if (challenge.status === "live") return reply({ ok: true, checks: [], already: true });
    const proof = await proveChallenge(challenge, key);
    if (!proof.ok) return reply(proof, 422);
    const { error: liveError } = await db.from("challenges").update({ status: "live" }).eq("id", challengeId);
    if (liveError) return refuse(500, liveError.message);
    return reply(proof);
  }

  // suggest: a variant from Gemini, saved as a draft, proved but not made live
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!apiKey) return refuse(503, "The AI isn't set up on the server yet (GEMINI_API_KEY).");
  let variant: Variant;
  try {
    variant = await suggestVariant({ apiKey, models: geminiModels((n) => Deno.env.get(n)) }, challenge, key);
  } catch (e) {
    return refuse(503, e instanceof Error ? e.message : "The AI couldn't draft a variant. Try again.");
  }

  // the next free id: <base>-v2, -v3 …
  const base = challenge.id.replace(/-v\d+$/, "").slice(0, 55);
  const { data: taken } = await db.from("challenges").select("id").like("id", `${base}-v%`);
  const used = new Set((taken ?? []).map((t: { id: string }) => t.id));
  let n = 2;
  while (used.has(`${base}-v${n}`)) n++;
  const id = `${base}-v${n}`;

  const { error: insertError } = await db.from("challenges").insert({
    id,
    skill_id: challenge.skill_id,
    kind: challenge.kind,
    mode: challenge.mode,
    language: challenge.language,
    title: variant.title,
    task: variant.task,
    code: variant.code,
    options: variant.options,
    minutes: challenge.minutes,
    status: "draft",
  });
  if (insertError) return refuse(422, `The AI's draft didn't fit: ${insertError.message}`);
  const { error: keyError } = await db.from("challenge_keys").insert({ challenge_id: id, ...variant.key });
  if (keyError) {
    await db.from("challenges").delete().eq("id", id);
    return refuse(422, `The AI's answer key didn't fit: ${keyError.message}`);
  }
  const proof = await proveChallenge({ ...challenge, id, task: variant.task, code: variant.code, options: variant.options }, { ...key, ...variant.key });
  return reply({ id, proof });
});
