import AsyncStorage from "@react-native-async-storage/async-storage";

import { demoRoles } from "./demo/auth";
import { demoHome } from "./demo/home";
import { demoAlternateRoleWeights, demoProfileSkills } from "./demo/profile";
import { isReady, pointsToReady, readiness, READY_AT, type SkillStatus } from "./fitEngine";
import { supabase } from "./supabase";
import { isTestMode } from "./testMode";

export const DEMO_ROLE_KEY = "skillproof:demo:profile-target-role";

export type ReadinessSkill = {
  id: string;
  name: string;
  status: SkillStatus;
  weight: number;
};

export type ReadinessSnapshot = {
  roleId: string;
  role: string;
  skills: ReadinessSkill[];
  percent: number;
  readyAt: number;
  ready: boolean;
  pointsToReady: number;
};

function snapshot(roleId: string, role: string, skills: ReadinessSkill[]): ReadinessSnapshot {
  const percent = readiness(skills, Object.fromEntries(skills.map(({ id, weight }) => [id, weight])));
  return { roleId, role, skills, percent, readyAt: READY_AT, ready: isReady(percent), pointsToReady: pointsToReady(percent) };
}

export async function getDemoRoleId(): Promise<string> {
  const saved = await AsyncStorage.getItem(DEMO_ROLE_KEY);
  return saved && demoRoles.some(({ id }) => id === saved) ? saved : "web";
}

async function getDemoReadiness(): Promise<ReadinessSnapshot> {
  const roleId = await getDemoRoleId();
  const role = demoRoles.find(({ id }) => id === roleId)?.label ?? demoHome.student.role;
  const demoSkills = demoHome.readiness.skills;
  if (roleId === "web") {
    return snapshot(roleId, role, demoSkills.map((skill) => ({ ...skill, id: skill.name })));
  }
  const names = new Map(demoProfileSkills.map(({ id, name }) => [id, name]));
  const statuses = new Map(demoSkills.map(({ name, status }) => [name, status]));
  const skills = Object.entries(demoAlternateRoleWeights[roleId] ?? {}).flatMap(([id, weight]) => {
    const name = names.get(id);
    return name ? [{ id, name, weight, status: statuses.get(name) ?? "not_yet" }] : [];
  });
  return snapshot(roleId, role, skills);
}

type RoleSkillRow = { skill_id: string; weight: number; skills: { name: string } | null };
type StudentSkillRow = { skill_id: string; status: SkillStatus };
type StudentRoleRow = { job_role_id: string | null; job_roles: { name: string } | null };

/** Current weighted result for a known student and role. Role skill order comes from the catalogue. */
export async function getReadinessForRole(studentId: string, roleId: string, role: string): Promise<ReadinessSnapshot> {
  const client = supabase();
  const [requirements, progress] = await Promise.all([
    client.from("job_role_skills").select("skill_id, weight, skills(name)")
      .eq("job_role_id", roleId).order("position")
      .overrideTypes<RoleSkillRow[], { merge: false }>(),
    client.from("student_skills").select("skill_id, status").eq("student_id", studentId)
      .overrideTypes<StudentSkillRow[], { merge: false }>(),
  ]);
  if (requirements.error || progress.error) {
    throw new Error("Couldn't load your readiness. Check your connection and try again.");
  }

  const statuses = new Map(progress.data.map(({ skill_id, status }) => [skill_id, status]));
  return snapshot(roleId, role, requirements.data.map(({ skill_id, weight, skills }) => ({
    id: skill_id,
    name: skills?.name ?? skill_id,
    weight,
    status: statuses.get(skill_id) ?? "not_yet",
  })));
}

export async function getStudentReadiness(): Promise<ReadinessSnapshot | null> {
  if (isTestMode) return getDemoReadiness();
  const client = supabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) throw new Error("Sign in again to view your readiness.");

  const { data, error } = await client.from("student_profiles")
    .select("job_role_id, job_roles(name)").eq("id", user.id).maybeSingle()
    .overrideTypes<StudentRoleRow, { merge: false }>();
  if (error) throw new Error("Couldn't load your target role. Check your connection and try again.");
  if (!data?.job_role_id || !data.job_roles) return null;
  return getReadinessForRole(user.id, data.job_role_id, data.job_roles.name);
}
