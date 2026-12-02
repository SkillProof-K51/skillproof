// grade-attempt (Module 3, Azim): the only way a challenge answer becomes a score.
//
// The app sends { challengeId, answer } with the student's session. This function, on the server:
//   1. checks who is asking (their session token),
//   2. loads the live challenge and its hidden answer key with the service role,
//   3. grades the answer itself (_shared/grade: QuickJS sandbox · throwaway SQLite · pick check ·
//      Gemini against the rubric for Explain it — GEMINI_API_KEY is a Supabase secret),
//   4. saves it through public.record_attempt(), which decides pass / Practised in the database.
// The app never sends a score and never sees the answer key (AGENTS.md rules 2, 5, 7).
// Deploy: `supabase functions deploy grade-attempt` (docs/m3-challenges.md).
import { createClient } from "@supabase/supabase-js";

import { AiUnavailable, geminiJudge, gradeAnswer, type AnswerKey, type ChallengeForGrading } from "../_shared/grade/index.mts";

// Google's alias for its current Flash model; set GEMINI_MODEL to pin one (docs/m3-challenges.md).
const DEFAULT_MODEL = "gemini-flash-latest";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const refuse = (status: number, error: string) => reply({ error }, status);

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return refuse(405, "Send the answer with POST.");

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return refuse(500, "The grader isn't set up on the server.");

  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) return refuse(401, "Log in first.");
  const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: who, error: whoError } = await admin.auth.getUser(token);
  if (whoError || !who.user) return refuse(401, "Your session has ended. Log in again.");

  let challengeId: unknown;
  let answer: unknown;
  try {
    ({ challengeId, answer } = await req.json());
  } catch {
    return refuse(400, "Send { challengeId, answer }.");
  }
  if (typeof challengeId !== "string" || typeof answer !== "string") return refuse(400, "Send { challengeId, answer }.");

  const { data: challenge, error: challengeError } = await admin
    .from("challenges")
    .select("id, mode, language, task, code, options")
    .eq("id", challengeId)
    .eq("status", "live")
    .maybeSingle<ChallengeForGrading>();
  if (challengeError) return refuse(500, challengeError.message);
  if (!challenge) return refuse(404, "This challenge isn't available any more.");

  const { data: key, error: keyError } = await admin
    .from("challenge_keys")
    .select("tests, setup_sql, solution, ordered, bug_line, fix_option, hint, rubric")
    .eq("challenge_id", challengeId)
    .maybeSingle<AnswerKey>();
  if (keyError) return refuse(500, keyError.message);
  if (!key) return refuse(409, "This challenge isn't ready yet: it has no answer key.");

  const geminiKey = Deno.env.get("GEMINI_API_KEY");
  const judge = geminiKey ? geminiJudge({ apiKey: geminiKey, model: Deno.env.get("GEMINI_MODEL") || DEFAULT_MODEL }) : undefined;

  let graded;
  try {
    graded = await gradeAnswer(challenge, key, answer, judge);
  } catch (e) {
    // the AI couldn't mark it this time: nothing is recorded, the student tries again (rule 11)
    if (e instanceof AiUnavailable) return refuse(503, e.message);
    return refuse(422, e instanceof Error ? e.message : "This answer couldn't be graded.");
  }

  const { data: recorded, error: recordError } = await admin.rpc("record_attempt", {
    p_student: who.user.id,
    p_challenge: challengeId,
    p_answer: answer,
    p_score: graded.score,
    p_checks: graded.checks,
    p_feedback: graded.feedback ?? null,
  });
  if (recordError) {
    return recordError.code === "42501" ? refuse(403, "Only students take challenges.") : refuse(500, recordError.message);
  }
  return reply({ ...recorded, checks: graded.checks, feedback: graded.feedback ?? null });
});
