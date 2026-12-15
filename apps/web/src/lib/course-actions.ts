"use server";

import { revalidatePath } from "next/cache";

import { requireAccount } from "./account";
import { COURSE_CODE_PATTERN, parseCourseForm, type CourseErrors } from "./course-form";
import { SKILL_ID_PATTERN } from "./skill-form";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type CourseActionResult = { ok: boolean; message: string; errors?: CourseErrors };

const text = (v: unknown) => (typeof v === "string" ? v : "");

function courseMessage(error: { code?: string; message: string }): string {
  if (error.code === "23505") return "Another course already has that code.";
  if (error.code === "42501") return "Only an admin or an approved coordinator can change courses.";
  if (error.code === "23514") return "Check the course code and name.";
  return `Couldn’t save it: ${error.message}`;
}

function mapMessage(error: { code?: string; message: string }): string {
  if (error.code === "23503") return "That course or one of those skills no longer exists. Refresh the page and try again.";
  if (error.code === "23505") return "This course map changed in another tab. Refresh the page and try again.";
  if (error.code === "42501") return "Only an admin or an approved coordinator can change course maps.";
  return `Couldn’t save the course map: ${error.message}`;
}

function revalidateCourseViews() {
  revalidatePath("/coordinator/course-maps");
  revalidatePath("/reports/curriculum-gap");
  revalidatePath("/admin/skills");
}

/**
 * Adds a course (`previousCode === null`) or updates its code and name. Correcting the code moves
 * its mapped skills automatically (`on update cascade` on `course_skills.course_code`).
 */
export async function saveCourse(previousCode: string | null, values: { code: string; name: string }): Promise<CourseActionResult> {
  await requireAccount(["admin", "coordinator"]);
  const isNew = previousCode === null;
  if (!isNew && !COURSE_CODE_PATTERN.test(text(previousCode))) {
    return { ok: false, message: "That isn’t a course code. Refresh the page." };
  }
  const parsed = parseCourseForm({ code: text(values?.code), name: text(values?.name) });
  if (!parsed.ok) return { ok: false, message: "Check the fields marked in red.", errors: parsed.errors };
  if (isTestMode) return { ok: true, message: "Test mode: nothing was saved." };

  const { course } = parsed;
  const db = await createClient();
  const saved = isNew
    ? await db.from("courses").insert(course).select("code")
    : await db.from("courses").update({ code: course.code, name: course.name }).eq("code", previousCode).select("code");
  if (saved.error) return { ok: false, message: courseMessage(saved.error) };
  if (!saved.data?.length) return { ok: false, message: "That course no longer exists. Refresh the page." };

  revalidateCourseViews();
  if (isNew) return { ok: true, message: `Added ${course.code} — ${course.name}.` };
  if (previousCode !== course.code) return { ok: true, message: `Saved ${course.code}. Its skill mappings moved to the new code.` };
  return { ok: true, message: `Saved ${course.code}.` };
}

/** Deletes a course and its `course_skills` rows (`on delete cascade`). Skills stay in the catalogue. */
export async function deleteCourse(code: string): Promise<CourseActionResult> {
  await requireAccount(["admin", "coordinator"]);
  if (!COURSE_CODE_PATTERN.test(text(code))) return { ok: false, message: "That isn’t a course code. Refresh the page." };
  if (isTestMode) return { ok: true, message: "Test mode: nothing was deleted." };

  const { data, error } = await (await createClient()).from("courses").delete().eq("code", code).select("code");
  if (error) return { ok: false, message: error.code === "42501" ? "Only an admin or an approved coordinator can change courses." : `Couldn’t delete it: ${error.message}` };
  if (!data?.length) return { ok: false, message: "It was already gone. Refresh the page." };

  revalidateCourseViews();
  return { ok: true, message: `Deleted ${code}, with its skill mappings.` };
}

/**
 * Replaces the skills mapped to one course using INSERT for added skills and DELETE for removed
 * ones. `course_skills` intentionally grants no UPDATE privilege (a map row is added or removed,
 * never edited), so this never calls upsert-with-update.
 */
export async function saveCourseSkills(courseCode: string, skillIds: string[]): Promise<CourseActionResult> {
  await requireAccount(["admin", "coordinator"]);
  if (!COURSE_CODE_PATTERN.test(text(courseCode)) || !Array.isArray(skillIds)) {
    return { ok: false, message: "That isn’t a valid course map. Refresh the page and try again." };
  }
  const uniqueIds = [...new Set(skillIds.map(text))];
  if (uniqueIds.some((id) => !SKILL_ID_PATTERN.test(id))) {
    return { ok: false, message: "One of those skills isn’t valid. Refresh the page and try again." };
  }
  if (isTestMode) return { ok: true, message: "Test mode: nothing was saved." };

  const db = await createClient();
  const existing = await db.from("courses").select("code, course_skills(skill_id)").eq("code", courseCode).maybeSingle();
  if (existing.error) return { ok: false, message: `Couldn’t load the course map: ${existing.error.message}` };
  if (!existing.data) return { ok: false, message: "That course no longer exists. Refresh the page." };

  const rawRows = (existing.data as unknown as { course_skills: { skill_id: string }[] }).course_skills ?? [];
  const current = new Set(rawRows.map((r) => r.skill_id));
  const wanted = new Set(uniqueIds);
  const toAdd = uniqueIds.filter((id) => !current.has(id));
  const toRemove = [...current].filter((id) => !wanted.has(id));
  if (toAdd.length === 0 && toRemove.length === 0) return { ok: true, message: "No changes to save." };

  if (toAdd.length > 0) {
    const added = await db.from("course_skills").insert(toAdd.map((skill_id) => ({ course_code: courseCode, skill_id })));
    if (added.error) return { ok: false, message: mapMessage(added.error) };
  }
  if (toRemove.length > 0) {
    const removed = await db.from("course_skills").delete().eq("course_code", courseCode).in("skill_id", toRemove);
    if (removed.error) {
      revalidateCourseViews();
      return {
        ok: false,
        message: toAdd.length > 0
          ? `Added the new skills, but couldn’t remove the unticked ones (${removed.error.message}). Refresh and save again.`
          : mapMessage(removed.error),
      };
    }
  }

  revalidateCourseViews();
  return { ok: true, message: `Saved ${uniqueIds.length} ${uniqueIds.length === 1 ? "skill" : "skills"} for ${courseCode}.` };
}
