"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { requireAccount } from "./account";
import type { FormState } from "./auth-rules";
import { parseChallengeForm, type ChallengeFormValues, type Mode } from "./challenge-form";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type ActionResult = { ok: boolean; message: string; checks?: { label: string; passed: boolean; detail?: string }[]; id?: string };

const FIELDS = ["id", "skill_id", "mode", "language", "title", "task", "code", "minutes", "hint", "tests", "solution", "setup_sql", "options", "bug_line", "fix_option", "rubric"] as const;

function readForm(form: FormData): ChallengeFormValues {
  const v = Object.fromEntries(FIELDS.map((f) => [f, String(form.get(f) ?? "")])) as Omit<ChallengeFormValues, "ordered" | "mode"> & { mode: string };
  return { ...v, mode: v.mode as Mode, ordered: form.get("ordered") === "on" };
}

/** Adds a challenge (a draft) or saves changes to one. Saving a live one takes it back to draft. */
export async function saveChallenge(_: FormState, form: FormData): Promise<FormState> {
  await requireAccount(["admin"]);
  const values = readForm(form);
  const isNew = form.get("existing") !== "yes";
  const parsed = parseChallengeForm(values);
  const keep = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, String(v)]));
  if (!parsed.ok) return { errors: parsed.errors, values: keep, tone: "error", message: "Check the fields marked in red." };
  if (isTestMode) return { values: keep, tone: "success", message: "Test mode: nothing was saved." };

  const db = await createClient();
  const { id, ...fields } = parsed.challenge;
  const saved = isNew ? await db.from("challenges").insert(parsed.challenge) : await db.from("challenges").update(fields).eq("id", id);
  if (saved.error) {
    const message = saved.error.code === "23505" ? "A challenge with that id already exists. Pick another id." : `Couldn’t save it: ${saved.error.message}`;
    return { values: keep, tone: "error", message };
  }
  const key = await db.from("challenge_keys").upsert({ challenge_id: id, ...parsed.key }, { onConflict: "challenge_id" });
  if (key.error) return { values: keep, tone: "error", message: `Saved the challenge, but not its answer key: ${key.error.message}` };

  revalidatePath("/admin/challenges");
  if (isNew) redirect(`/admin/challenges/${id}?saved=1`);
  revalidatePath(`/admin/challenges/${id}`);
  return { values: keep, tone: "success", message: "Saved. It is a draft until you prove it (Go live)." };
}

const invoke = async (action: "prove" | "suggest", challengeId: string) => {
  const { data, error } = await (await createClient()).functions.invoke("challenge-admin", { body: { action, challengeId } });
  if (!error) return { data: data as Record<string, unknown>, error: null };
  // the function's own words, when it sent some (a 422 proof carries its checks)
  const body = (await (error as { context?: Response }).context?.json?.().catch(() => null)) as Record<string, unknown> | null;
  return { data: body, error: (body?.error as string | undefined) ?? error.message };
};

/** Proves the challenge with the real grader; proven → live (the function sets it, not the portal). */
export async function goLive(id: string): Promise<ActionResult> {
  await requireAccount(["admin"]);
  if (isTestMode) return { ok: true, message: "Test mode: nothing was proven or saved." };
  const { data, error } = await invoke("prove", id);
  const checks = (data?.checks as ActionResult["checks"]) ?? undefined;
  revalidatePath("/admin/challenges");
  revalidatePath(`/admin/challenges/${id}`);
  if (data?.ok) return { ok: true, message: "Proven and live: students can take it now.", checks };
  return { ok: false, message: checks ? "Not proven yet: fix what's marked and try again." : `Couldn’t prove it: ${error}`, checks };
}

/** Gemini drafts a variant in the same way of answering; it is saved as a draft for you to check. */
export async function suggestVariant(id: string): Promise<ActionResult> {
  await requireAccount(["admin"]);
  if (isTestMode) return { ok: true, message: "Test mode: no AI draft was made." };
  const { data, error } = await invoke("suggest", id);
  if (error || !data?.id) return { ok: false, message: error ?? "The AI couldn't draft a variant. Try again." };
  revalidatePath("/admin/challenges");
  return { ok: true, message: "AI draft saved. Read it, fix it, then prove it.", id: String(data.id) };
}

/** Takes a live challenge off students' lists (draft) or for good (retired). Attempts stay. */
export async function setChallengeStatus(id: string, status: "draft" | "retired"): Promise<ActionResult> {
  await requireAccount(["admin"]);
  if (isTestMode) return { ok: true, message: "Test mode: nothing was saved." };
  const { error } = await (await createClient()).from("challenges").update({ status }).eq("id", id);
  if (error) return { ok: false, message: `Couldn’t change it: ${error.message}` };
  revalidatePath("/admin/challenges");
  revalidatePath(`/admin/challenges/${id}`);
  return { ok: true, message: status === "retired" ? "Retired: students no longer see it. Their passes stay." : "Back to draft: students no longer see it." };
}

/** Deletes a challenge nobody has answered. One with attempts is refused by the database: retire it. */
export async function deleteChallenge(id: string): Promise<ActionResult> {
  await requireAccount(["admin"]);
  if (isTestMode) return { ok: true, message: "Test mode: nothing was deleted." };
  const { data, error } = await (await createClient()).from("challenges").delete().eq("id", id).select("id");
  if (error) {
    // rule 11: the database's refusal, in plain words
    if (error.code === "23001" || error.code === "23503") return { ok: false, message: "Students have answered it, so it can't be deleted. Retire it instead: their passes stay." };
    return { ok: false, message: `Couldn’t delete it: ${error.message}` };
  }
  if (!data?.length) return { ok: false, message: "It was already gone." };
  revalidatePath("/admin/challenges");
  redirect("/admin/challenges?deleted=1");
}
