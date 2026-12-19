import "server-only";

import { demoSkills } from "./demo/catalogue";
import { demoCourses } from "./demo/courses";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

/** One skill a course can teach. */
export type CourseSkill = { id: string; name: string };

/** One faculty course and the skills it teaches, sorted by skill name. */
export type CourseRow = {
  code: string;
  name: string;
  skills: CourseSkill[];
};

/** Everything the Course maps page needs: the courses with their mappings, and the full skill catalogue. */
export type CourseMapsData = {
  courses: CourseRow[];
  catalogue: CourseSkill[];
};

type RawCourse = {
  code: string;
  name: string;
  course_skills: { skill_id: string; skills: { id: string; name: string } | null }[];
};

const byName = (a: CourseSkill, b: CourseSkill) => a.name.localeCompare(b.name);

/** Loads all courses with their mapped skills, plus the skill catalogue to pick from. */
export async function getCourseMaps(): Promise<CourseMapsData> {
  if (isTestMode) {
    const catalogue: CourseSkill[] = demoSkills.map((s) => ({ id: s.id, name: s.name })).sort(byName);
    const byId = new Map(catalogue.map((s) => [s.id, s]));
    const courses: CourseRow[] = [...demoCourses]
      .sort((a, b) => a.code.localeCompare(b.code))
      .map((c) => ({
        code: c.code,
        name: c.name,
        skills: c.skillIds.flatMap((id) => {
          const s = byId.get(id);
          return s ? [s] : [];
        }).sort(byName),
      }));
    return { courses, catalogue };
  }

  const db = await createClient();
  const [coursesRes, skillsRes] = await Promise.all([
    db.from("courses").select("code, name, course_skills(skill_id, skills(id, name))").order("code"),
    db.from("skills").select("id, name").order("name"),
  ]);
  if (coursesRes.error) throw new Error(`Couldn’t load the courses: ${coursesRes.error.message}`);
  if (skillsRes.error) throw new Error(`Couldn’t load the skills: ${skillsRes.error.message}`);

  const catalogue: CourseSkill[] = (skillsRes.data ?? []).map((s) => ({ id: s.id, name: s.name }));
  const courses: CourseRow[] = ((coursesRes.data ?? []) as unknown as RawCourse[]).map((c) => ({
    code: c.code,
    name: c.name,
    skills: c.course_skills
      .map((m) => ({ id: m.skill_id, name: m.skills?.name ?? m.skill_id }))
      .sort(byName),
  }));
  return { courses, catalogue };
}
