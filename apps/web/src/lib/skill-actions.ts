"use server";

import { revalidatePath } from "next/cache";

import { requireAccount } from "./account";
import { demoSkills } from "./demo/catalogue";
import { firstBlockingTable, parseSkillForm, refusalMessage, roadmapRefusal, skillRefusal, SKILL_ID_PATTERN, type SkillErrors } from "./skill-form";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type SkillActionResult = { ok: boolean; message: string; errors?: SkillErrors };

const text = (v: unknown) => (typeof v === "string" ? v : "");

function saveMessage(error: { code?: string; message: string }): string {
  if (error.code === "23505") return /skills_name_key/.test(error.message) ? "Another skill already has that name." : "A skill with that id already exists. Pick another id.";
  if (error.code === "42501") return "Only an admin can change the catalogue.";
  return `Couldn’t save it: ${error.message}`;
}

/** Adds a skill or saves a new name and description for one (its id never changes). */
export async function saveSkill(isNew: boolean, values: { id: string; name: string; description: string }): Promise<SkillActionResult> {
  await requireAccount(["admin"]);
  // the form is only a browser: check what arrived, with the same rules the form shows
  const parsed = parseSkillForm({ id: text(values?.id), name: text(values?.name), description: text(values?.description) }, isNew === true);
  if (!parsed.ok) return { ok: false, message: "Check the fields marked in red.", errors: parsed.errors };
  if (isTestMode) return { ok: true, message: "Test mode: nothing was saved." };

  const { skill } = parsed;
  const db = await createClient();
  const saved =
    isNew === true
      ? await db.from("skills").insert(skill).select("id")
      : await db.from("skills").update({ name: skill.name, description: skill.description }).eq("id", skill.id).select("id");
  if (saved.error) return { ok: false, message: saveMessage(saved.error) };
  if (!saved.data?.length) return { ok: false, message: "That skill no longer exists. Refresh the page." };
  revalidatePath("/admin/skills");
  revalidatePath("/admin/roles");
  return { ok: true, message: isNew === true ? `Added “${skill.name}”.` : `Saved “${skill.name}”.` };
}

/**
 * Deletes a skill. One a student holds, a project needs, a challenge is written for, or an answer
 * or passport points at is refused by the database; the refusal is shown in plain words (rule 11).
 * A skill still on a roadmap is kept by the portal until it is taken off (so no role is left with
 * weights that don't add up to 100); one that is only on course maps goes, and leaves them.
 */
export async function deleteSkill(id: string): Promise<SkillActionResult> {
  await requireAccount(["admin"]);
  if (!SKILL_ID_PATTERN.test(text(id))) return { ok: false, message: "That isn’t a skill id. Refresh the page." };
  if (isTestMode) {
    // no database to ask, so answer from the demo's counts, the way the real run would
    const demo = demoSkills.find((s) => s.id === id);
    const onRoadmap = roadmapRefusal(demo?.roles.map((r) => r.name) ?? []);
    if (onRoadmap) return { ok: false, message: `Test mode: ${onRoadmap}` };
    const table = demo ? firstBlockingTable(demo.usage) : null;
    if (!table) return { ok: true, message: "Test mode: nothing was deleted." };
    const reason = skillRefusal({ code: "23001", details: `Key (id)=(${id}) is referenced from table "${table}".` }) ?? "";
    return { ok: false, message: `Test mode: the database would say no. ${refusalMessage(reason)}` };
  }

  const db = await createClient();
  const onRoadmaps = await db.from("job_role_skills").select("job_roles(name)").eq("skill_id", id);
  if (onRoadmaps.error) return { ok: false, message: `Couldn’t check the roadmaps: ${onRoadmaps.error.message}` };
  const roadmapNames = ((onRoadmaps.data ?? []) as unknown as { job_roles: { name: string } | null }[]).flatMap((r) => (r.job_roles ? [r.job_roles.name] : [])).sort();
  const onRoadmap = roadmapRefusal(roadmapNames);
  if (onRoadmap) return { ok: false, message: onRoadmap };

  const { data, error } = await db.from("skills").delete().eq("id", id).select("id");
  if (error) {
    const reason = skillRefusal(error);
    return { ok: false, message: reason ? refusalMessage(reason) : `Couldn’t delete it: ${error.message}` };
  }
  if (!data?.length) return { ok: false, message: "It was already gone. Refresh the page." };
  revalidatePath("/admin/skills");
  revalidatePath("/admin/roles");
  return { ok: true, message: "Deleted. It is gone from the course maps too." };
}
