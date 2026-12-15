import "server-only";

import { curriculumGapReport, type CurriculumGapReport, type GapCourseInput, type GapRoleInput } from "./curriculum-gap";
import { demoRoleDetails } from "./demo/catalogue";
import { demoCourses } from "./demo/courses";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

type RawRole = {
  id: string;
  name: string;
  job_role_skills: { skill_id: string; position: number; weight: number; skills: { name: string } | null }[];
};

type RawCourse = {
  code: string;
  name: string;
  course_skills: { skill_id: string }[];
};

/**
 * The curriculum gap report (Module 1, PR B): compares every job role's roadmap weights against
 * the faculty's course ↔ skill maps, scored in one place (lib/curriculum-gap.ts).
 */
export async function getCurriculumGap(): Promise<CurriculumGapReport> {
  if (isTestMode) {
    const roles: GapRoleInput[] = demoRoleDetails.map((r) => ({
      id: r.id,
      name: r.name,
      skills: r.roadmap.map((s, i) => ({ skillId: s.skillId, skill: s.name, position: i + 1, weight: s.weight })),
    }));
    return curriculumGapReport(roles, demoCourses);
  }

  const db = await createClient();
  const [rolesRes, coursesRes] = await Promise.all([
    db.from("job_roles").select("id, name, job_role_skills(skill_id, position, weight, skills(name))").order("name"),
    db.from("courses").select("code, name, course_skills(skill_id)").order("code"),
  ]);
  if (rolesRes.error) throw new Error(`Couldn’t load the roles: ${rolesRes.error.message}`);
  if (coursesRes.error) throw new Error(`Couldn’t load the course maps: ${coursesRes.error.message}`);

  const roles: GapRoleInput[] = ((rolesRes.data ?? []) as unknown as RawRole[]).map((r) => ({
    id: r.id,
    name: r.name,
    skills: r.job_role_skills.map((s) => ({
      skillId: s.skill_id,
      skill: s.skills?.name ?? s.skill_id,
      position: s.position,
      weight: s.weight,
    })),
  }));
  const courses: GapCourseInput[] = ((coursesRes.data ?? []) as unknown as RawCourse[]).map((c) => ({
    code: c.code,
    name: c.name,
    skillIds: c.course_skills.map((m) => m.skill_id),
  }));

  return curriculumGapReport(roles, courses);
}
