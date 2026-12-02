"use server";

import { revalidatePath } from "next/cache";

import { requireAccount } from "./account";
import { demoSkills } from "./demo/catalogue";
import { firstBlockingTable, parseSkillForm, refusalMessage, skillRefusal, SKILL_ID_PATTERN, type SkillErrors } from "./skill-form";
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
 * A skill that is only on roadmaps and course maps goes, and leaves them.
 */
export async function deleteSkill(id: string): Promise<SkillActionResult> {
  await requireAccount(["admin"]);
  if (!SKILL_ID_PATTERN.test(text(id))) return { ok: false, message: "That isn’t a skill id. Refresh the page." };
  if (isTestMode) {
    // no database to ask, so refuse the way it would, from the demo's counts
    const demo = demoSkills.find((s) => s.id === id);
    const table = demo ? firstBlockingTable(demo.usage) : null;
    if (!table) return { ok: true, message: "Test mode: nothing was deleted." };
    const reason = skillRefusal({ code: "23001", details: `Key (id)=(${id}) is referenced from table "${table}".` }) ?? "";
    return { ok: false, message: `Test mode: the database would say no. ${refusalMessage(reason)}` };
  }

  const { data, error } = await (await createClient()).from("skills").delete().eq("id", id).select("id");
  if (error) {
    const reason = skillRefusal(error);
    return { ok: false, message: reason ? refusalMessage(reason) : `Couldn’t delete it: ${error.message}` };
  }
  if (!data?.length) return { ok: false, message: "It was already gone. Refresh the page." };
  revalidatePath("/admin/skills");
  revalidatePath("/admin/roles");
  return { ok: true, message: "Deleted. It is gone from every roadmap and course map too." };
}
