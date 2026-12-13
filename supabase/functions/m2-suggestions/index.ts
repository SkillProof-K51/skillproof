import { createClient } from "@supabase/supabase-js";

import { geminiModels } from "../_shared/gemini.mts";
import { explainMatch, suggestRoadmap, SuggestionsUnavailable, type Skill } from "../_shared/m2-suggestions.mts";

type StudentRow = { job_role_id: string | null; aim: string | null; job_roles: { name: string } | null };
type RoleSkillRow = { skill_id: string; weight: number; skills: { name: string } | null };
type ProjectRow = { micro_project_skills: { skill_id: string; skills: { name: string } | null }[] };
type StatusRow = { skill_id: string; status: Skill["status"] };

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const PROJECT_ID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const response = (body: object, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const refuse = (status: number, error: string) => response({ error }, status);

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") return refuse(405, "Use POST to request a suggestion.");

  const authorization = request.headers.get("Authorization");
  const token = authorization?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (!token) return refuse(401, "Sign in to view AI suggestions.");

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !anonKey) return refuse(503, "AI suggestions are temporarily unavailable.");
  // Use the student's JWT for each query so Supabase applies the existing student and project RLS.
  const db = createClient(url, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: identity, error: identityError } = await db.auth.getUser(token);
  if (identityError || !identity.user) return refuse(401, "Your session has ended. Sign in again.");
  const studentId = identity.user.id;

  const input = await request.json().catch(() => null) as { kind?: unknown; projectId?: unknown } | null;
  if (input?.kind !== "roadmap" && input?.kind !== "match") return refuse(400, "Choose roadmap or match.");
  const projectId = typeof input.projectId === "string" && PROJECT_ID.test(input.projectId) ? input.projectId : null;
  if (input.kind === "match" && !projectId) return refuse(400, "Choose a valid micro-project.");

  const [account, student, statuses] = await Promise.all([
    db.from("profiles").select("role, status").eq("id", studentId).maybeSingle(),
    db.from("student_profiles").select("job_role_id, aim, job_roles(name)").eq("id", studentId).maybeSingle<StudentRow>(),
    db.from("student_skills").select("skill_id, status").eq("student_id", studentId)
      .overrideTypes<StatusRow[], { merge: false }>(),
  ]);
  if (account.error || student.error || statuses.error) return refuse(503, "Couldn't load your skills. Try again.");
  if (account.data?.role !== "student" || account.data.status !== "active" || !student.data) {
    return refuse(403, "AI suggestions are available to active students.");
  }
  const statusById = new Map(statuses.data.map(({ skill_id, status }) => [skill_id, status]));
  const skill = ({ skill_id, skills }: { skill_id: string; skills: { name: string } | null }): Skill => ({
    id: skill_id, name: skills?.name ?? skill_id, status: statusById.get(skill_id) ?? "not_yet",
  });
  const apiKey = Deno.env.get("GEMINI_API_KEY");
  const model = apiKey ? { apiKey, models: geminiModels((name) => Deno.env.get(name)) } : null;

  try {
    if (input.kind === "roadmap") {
      const { job_role_id, job_roles, aim } = student.data;
      if (!job_role_id || !job_roles) return response({ source: "gemini", role: null, steps: [] });
      const { data: roadmap, error } = await db.from("job_role_skills")
        .select("skill_id, weight, skills(name)").eq("job_role_id", job_role_id).order("position")
        .overrideTypes<RoleSkillRow[], { merge: false }>();
      if (error) return refuse(503, "Couldn't load your target role skills. Try again.");
      if (!model) return refuse(503, "AI suggestions are not set up yet.");
      const steps = await suggestRoadmap({
        role: job_roles.name,
        aim,
        skills: roadmap.map((row) => ({ ...skill(row), weight: row.weight })),
      }, model);
      return response({ source: "gemini", role: job_roles.name, steps });
    }

    const { data: project, error } = await db.from("micro_projects")
      .select("micro_project_skills(skill_id, skills(name))").eq("id", projectId).eq("status", "open")
      .maybeSingle<ProjectRow>();
    if (error) return refuse(503, "Couldn't load this project. Try again.");
    if (!project) return refuse(404, "This project is no longer open.");
    if (!model) return refuse(503, "AI suggestions are not set up yet.");
    const sentences = await explainMatch(project.micro_project_skills.map(skill), model);
    return response({ source: "gemini", sentences });
  } catch (error) {
    return refuse(503, error instanceof SuggestionsUnavailable ? error.message : "AI suggestions are temporarily unavailable.");
  }
});
