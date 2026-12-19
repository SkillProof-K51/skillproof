// m4-first-review — Module 4's AI first review of a hand-in (Fiona's module; built by Azim, 19 Dec).
//
// The portal's server action calls this with the signed-in mentor's JWT. Every read runs as that
// mentor, so RLS decides what they may see; on top of that the function checks they are an active
// mentor and own the hand-in's project. Gemini only suggests per rubric line — it writes nothing:
// the rating and Verified stay with the mentor (private.submit_micro_project_rating).
import { createClient } from "@supabase/supabase-js";

import { geminiModels } from "../_shared/gemini.mts";
import { firstReview, ReviewUnavailable } from "../_shared/m4-first-review.mts";

type DeliverableRow = {
  link: string;
  reflection: string;
  applications: { micro_projects: { owner_id: string; title: string; description: string; deliverables: string[]; rubric: string[] } };
};

const ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const response = (body: object, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const refuse = (status: number, error: string) => response({ error }, status);

Deno.serve(async (request) => {
  if (request.method !== "POST") return refuse(405, "Use POST to ask for a first review.");
  const token = request.headers.get("Authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return refuse(401, "Sign in as a mentor to use the AI first review.");

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  if (!url || !anonKey || !apiKey) return refuse(503, "The AI first review isn't set up yet.");
  const db = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: identity, error: identityError } = await db.auth.getUser(token);
  if (identityError || !identity.user) return refuse(401, "Your session has ended. Sign in again.");

  const input = await request.json().catch(() => null) as { deliverableId?: unknown } | null;
  const deliverableId = typeof input?.deliverableId === "string" && ID.test(input.deliverableId) ? input.deliverableId : null;
  if (!deliverableId) return refuse(400, "Choose a hand-in to review.");

  const [account, deliverable] = await Promise.all([
    db.from("profiles").select("role, status").eq("id", identity.user.id).maybeSingle(),
    db.from("deliverables")
      .select("link, reflection, applications!inner(micro_projects!inner(owner_id, title, description, deliverables, rubric))")
      .eq("id", deliverableId).maybeSingle<DeliverableRow>(),
  ]);
  if (account.error || deliverable.error) return refuse(503, "Couldn't load the hand-in. Try again.");
  if (account.data?.role !== "mentor" || account.data.status !== "active") return refuse(403, "The AI first review is for active mentors.");
  const project = deliverable.data?.applications.micro_projects;
  if (!deliverable.data || !project || project.owner_id !== identity.user.id) return refuse(404, "This hand-in isn't one of your projects.");

  try {
    const lines = await firstReview({
      title: project.title,
      brief: project.description,
      handIn: project.deliverables,
      rubric: project.rubric,
      link: deliverable.data.link,
      reflection: deliverable.data.reflection,
    }, { apiKey, models: geminiModels((name) => Deno.env.get(name)) });
    return response({ source: "gemini", lines });
  } catch (error) {
    return refuse(503, error instanceof ReviewUnavailable ? error.message : "The AI first review is unavailable right now.");
  }
});
