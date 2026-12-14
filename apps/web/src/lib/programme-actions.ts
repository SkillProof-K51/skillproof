"use server";

import { revalidatePath } from "next/cache";

import { requireAccount } from "./account";
import { demoProgrammeRows } from "./demo/programmes";
import { parseProgrammeForm, PROGRAMME_ID_PATTERN, programmeRefusal, type ProgrammeErrors } from "./programme-form";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type ProgrammeActionResult = { ok: boolean; message: string; errors?: ProgrammeErrors };

const text = (v: unknown) => (typeof v === "string" ? v : "");

function saveMessage(error: { code?: string; message: string }): string {
  if (error.code === "23505") return /programmes_name_key/.test(error.message) ? "Another programme already has that name." : "A programme with that code already exists. Pick another code.";
  if (error.code === "42501") return "Only an admin can change the programmes.";
  return `Couldn’t save it: ${error.message}`;
}

/** Adds a programme or saves a new name for one (its code never changes). */
export async function saveProgramme(isNew: boolean, values: { id: string; name: string }): Promise<ProgrammeActionResult> {
  await requireAccount(["admin"]);
  // the form is only a browser: check what arrived, with the same rules the form shows
  const parsed = parseProgrammeForm({ id: text(values?.id), name: text(values?.name) }, isNew === true);
  if (!parsed.ok) return { ok: false, message: "Check the fields marked in red.", errors: parsed.errors };
  if (isTestMode) return { ok: true, message: "Test mode: nothing was saved." };

  const { programme } = parsed;
  const db = await createClient();
  const saved =
    isNew === true
      ? await db.from("programmes").insert(programme).select("id")
      : await db.from("programmes").update({ name: programme.name }).eq("id", programme.id).select("id");
  if (saved.error) return { ok: false, message: saveMessage(saved.error) };
  if (!saved.data?.length) return { ok: false, message: "That programme no longer exists. Refresh the page." };
  revalidatePath("/admin/programmes");
  revalidatePath("/admin/accounts");
  return { ok: true, message: isNew === true ? `Added “${programme.name}”. Students can pick it at sign-up now.` : `Saved “${programme.name}”.` };
}

/**
 * Deletes a programme. One a student is on is kept (lib/programme-form.ts): the database would only
 * empty their programme.
 */
export async function deleteProgramme(id: string): Promise<ProgrammeActionResult> {
  await requireAccount(["admin"]);
  if (!PROGRAMME_ID_PATTERN.test(text(id))) return { ok: false, message: "That isn’t a programme code. Refresh the page." };
  if (isTestMode) {
    const refusal = programmeRefusal(demoProgrammeRows.find((p) => p.id === id)?.students ?? 0);
    return refusal ? { ok: false, message: `Test mode: ${refusal}` } : { ok: true, message: "Test mode: nothing was deleted." };
  }

  const db = await createClient();
  const on = await db.from("student_profiles").select("id", { count: "exact", head: true }).eq("programme_id", id);
  if (on.error) return { ok: false, message: `Couldn’t check who is on it: ${on.error.message}` };
  const refusal = programmeRefusal(on.count ?? 0);
  if (refusal) return { ok: false, message: refusal };

  const { data, error } = await db.from("programmes").delete().eq("id", id).select("id");
  if (error) return { ok: false, message: error.code === "42501" ? "Only an admin can change the programmes." : `Couldn’t delete it: ${error.message}` };
  if (!data?.length) return { ok: false, message: "It was already gone. Refresh the page." };
  revalidatePath("/admin/programmes");
  revalidatePath("/admin/accounts");
  return { ok: true, message: "Deleted. Students can no longer pick it." };
}
