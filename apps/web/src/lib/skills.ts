import "server-only";

import { demoSkills } from "./demo/catalogue";
import type { SkillUsage } from "./skill-form";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

/** A roadmap a skill is on, with the weight it has there. */
export type SkillRoleUse = { id: string; name: string; weight: number };

/** One row of the admin's skill catalogue (Module 1): the skill, and everything that points at it. */
export type SkillRow = {
  id: string;
  name: string;
  description: string;
  /** What the database would refuse to delete it for (the five restrict tables). */
  usage: SkillUsage;
  /** Roadmaps it is on, by role name. The portal keeps a skill on a roadmap until it is taken off. */
  roles: SkillRoleUse[];
  /** Course maps it is on; they cascade too. */
  courses: number;
};

type Count = { count: number }[];
type Raw = {
  id: string;
  name: string;
  description: string;
  student_skills: Count;
  micro_project_skills: Count;
  challenges: Count;
  attempts: Count;
  evidence_items: Count;
  course_skills: Count;
  job_role_skills: { weight: number; job_roles: { id: string; name: string } | null }[];
};

const count = (c: Count) => c[0]?.count ?? 0;

/**
 * Every skill with what uses it, by name. One query: PostgREST counts each table that points at
 * skills. RLS lets an admin count them all; the delete itself is still the database's call.
 */
export async function getSkills(): Promise<SkillRow[]> {
  if (isTestMode) return demoSkills;
  const { data, error } = await (await createClient())
    .from("skills")
    .select(
      "id, name, description, student_skills(count), micro_project_skills(count), challenges(count), attempts(count), evidence_items(count), course_skills(count), job_role_skills(weight, job_roles(id, name))",
    )
    .order("name");
  if (error) throw new Error(`Couldn’t load the skills: ${error.message}`);
  return ((data ?? []) as unknown as Raw[]).map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    usage: { students: count(r.student_skills), projects: count(r.micro_project_skills), challenges: count(r.challenges), answers: count(r.attempts), evidence: count(r.evidence_items) },
    roles: r.job_role_skills.flatMap((j) => (j.job_roles ? [{ id: j.job_roles.id, name: j.job_roles.name, weight: j.weight }] : [])).sort((a, b) => a.name.localeCompare(b.name)),
    courses: count(r.course_skills),
  }));
}
