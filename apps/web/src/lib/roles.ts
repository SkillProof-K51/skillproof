import "server-only";

import { demoRoleDetails } from "./demo/catalogue";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

/** One skill on a role's roadmap, in the order students meet it. */
export type RoadmapSkill = { skillId: string; name: string; weight: number };

/** One row of the admin's role list (Module 1). */
export type RoleSummary = {
  id: string;
  name: string;
  description: string;
  skills: number;
  /** What the weights add up to now: 100 when the role is as it should be. */
  total: number;
  /** Students whose target role this is: their Readiness % uses the weights. */
  students: number;
};

/** A role and its roadmap, for the editor, with every skill the admin could add to it. */
export type RoleDetail = {
  id: string;
  name: string;
  description: string;
  students: number;
  roadmap: RoadmapSkill[];
  catalogue: { value: string; label: string }[];
};

const failed = (what: string, e: { message: string } | null) => {
  if (e) throw new Error(`Couldn’t load ${what}: ${e.message}`);
};

/** Every role with its weight total and how many students aim at it. */
export async function getRoles(): Promise<RoleSummary[]> {
  if (isTestMode) {
    return demoRoleDetails.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      skills: r.roadmap.length,
      total: r.roadmap.reduce((sum, s) => sum + s.weight, 0),
      students: r.students,
    }));
  }
  const { data, error } = await (await createClient())
    .from("job_roles")
    .select("id, name, description, job_role_skills(weight), student_profiles(count)")
    .order("name");
  failed("the roles", error);
  return ((data ?? []) as unknown as {
    id: string;
    name: string;
    description: string;
    job_role_skills: { weight: number }[];
    student_profiles: { count: number }[];
  }[]).map((r) => ({
    id: r.id,
    name: r.name,
    description: r.description,
    skills: r.job_role_skills.length,
    total: r.job_role_skills.reduce((sum, s) => sum + s.weight, 0),
    students: r.student_profiles[0]?.count ?? 0,
  }));
}

/** One role with its roadmap in order, or null. */
export async function getRole(id: string): Promise<RoleDetail | null> {
  if (isTestMode) return demoRoleDetails.find((r) => r.id === id) ?? null;
  const db = await createClient();
  const [role, skills] = await Promise.all([
    db
      .from("job_roles")
      .select("id, name, description, student_profiles(count), job_role_skills(skill_id, position, weight, skills(name))")
      .eq("id", id)
      .maybeSingle(),
    db.from("skills").select("id, name").order("name"),
  ]);
  failed("the role", role.error);
  failed("the skills", skills.error);
  if (!role.data) return null;
  const r = role.data as unknown as {
    id: string;
    name: string;
    description: string;
    student_profiles: { count: number }[];
    job_role_skills: { skill_id: string; position: number; weight: number; skills: { name: string } | null }[];
  };
  return {
    id: r.id,
    name: r.name,
    description: r.description,
    students: r.student_profiles[0]?.count ?? 0,
    roadmap: [...r.job_role_skills]
      .sort((a, b) => a.position - b.position)
      .map((s) => ({ skillId: s.skill_id, name: s.skills?.name ?? s.skill_id, weight: s.weight })),
    catalogue: (skills.data ?? []).map((s) => ({ value: s.id, label: s.name })),
  };
}
