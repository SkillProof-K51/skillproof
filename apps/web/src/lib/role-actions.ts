"use server";

import { revalidatePath } from "next/cache";

import { requireAccount } from "./account";
import { demoRoleDetails } from "./demo/catalogue";
import { parseRoleForm, ROLE_ID_PATTERN, roleRefusal, type RoleErrors } from "./role-form";
import { checkWeights } from "./role-weights";
import { SKILL_ID_PATTERN } from "./skill-form";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type RoadmapItem = { skillId: string; weight: number };
export type RoadmapResult = { ok: boolean; message: string };
export type RoleActionResult = { ok: boolean; message: string; errors?: RoleErrors; /** The new role's id, once it is really saved. */ id?: string };

const text = (v: unknown) => (typeof v === "string" ? v : "");

function saveMessage(error: { code?: string; message: string }): string {
  if (error.code === "23503") return "That role or one of those skills no longer exists. Refresh the page and try again.";
  if (error.code === "42501") return "Only an admin can edit a roadmap.";
  if (error.code === "23514") return "A weight is outside 1 to 100.";
  return `Couldn’t save it: ${error.message}`;
}

function roleMessage(error: { code?: string; message: string }): string {
  if (error.code === "23505") return /job_roles_name_key/.test(error.message) ? "Another role already has that name." : "A role with that id already exists. Pick another id.";
  if (error.code === "42501") return "Only an admin can change the roles.";
  return `Couldn’t save it: ${error.message}`;
}

/** Adds a role (its roadmap starts empty) or saves a new name and description for one (its id never changes). */
export async function saveRole(isNew: boolean, values: { id: string; name: string; description: string }): Promise<RoleActionResult> {
  await requireAccount(["admin"]);
  // the form is only a browser: check what arrived, with the same rules the form shows
  const parsed = parseRoleForm({ id: text(values?.id), name: text(values?.name), description: text(values?.description) }, isNew === true);
  if (!parsed.ok) return { ok: false, message: "Check the fields marked in red.", errors: parsed.errors };
  if (isTestMode) return { ok: true, message: "Test mode: nothing was saved." };

  const { role } = parsed;
  const db = await createClient();
  const saved =
    isNew === true
      ? await db.from("job_roles").insert(role).select("id")
      : await db.from("job_roles").update({ name: role.name, description: role.description }).eq("id", role.id).select("id");
  if (saved.error) return { ok: false, message: roleMessage(saved.error) };
  if (!saved.data?.length) return { ok: false, message: "That role no longer exists. Refresh the page." };
  revalidatePath("/admin/roles");
  revalidatePath(`/admin/roles/${role.id}`);
  revalidatePath("/admin/skills");
  return isNew === true
    ? { ok: true, message: `Added “${role.name}”. Now give it a roadmap.`, id: role.id }
    : { ok: true, message: `Saved “${role.name}”.` };
}

/**
 * Deletes a role and its roadmap. A role a student aims at is kept (lib/role-form.ts): the database
 * would only empty their target.
 */
export async function deleteRole(id: string): Promise<RoleActionResult> {
  await requireAccount(["admin"]);
  if (!ROLE_ID_PATTERN.test(text(id))) return { ok: false, message: "That isn’t a role id. Refresh the page." };
  if (isTestMode) {
    const refusal = roleRefusal(demoRoleDetails.find((r) => r.id === id)?.students ?? 0);
    return refusal ? { ok: false, message: `Test mode: ${refusal}` } : { ok: true, message: "Test mode: nothing was deleted." };
  }

  const db = await createClient();
  const aiming = await db.from("student_profiles").select("id", { count: "exact", head: true }).eq("job_role_id", id);
  if (aiming.error) return { ok: false, message: `Couldn’t check who aims at it: ${aiming.error.message}` };
  const refusal = roleRefusal(aiming.count ?? 0);
  if (refusal) return { ok: false, message: refusal };

  const { data, error } = await db.from("job_roles").delete().eq("id", id).select("id");
  if (error) return { ok: false, message: error.code === "42501" ? "Only an admin can change the roles." : `Couldn’t delete it: ${error.message}` };
  if (!data?.length) return { ok: false, message: "It was already gone. Refresh the page." };
  revalidatePath("/admin/roles");
  revalidatePath("/admin/skills");
  return { ok: true, message: "Deleted, with its roadmap." };
}

/**
 * Saves a role's roadmap: which skills, in what order, with what weights. It saves only when the
 * weights add up to exactly 100 (lib/role-weights.ts, the same check the editor shows). The new
 * rows go in first and the removed ones come off second, so a failure between the two leaves too
 * many skills rather than too few; the message says so.
 */
export async function saveRoadmap(roleId: string, items: RoadmapItem[]): Promise<RoadmapResult> {
  await requireAccount(["admin"]);
  // the editor is only a browser: check what arrived
  if (typeof roleId !== "string" || !ROLE_ID_PATTERN.test(roleId) || !Array.isArray(items)) return { ok: false, message: "That isn’t a roadmap. Refresh the page and try again." };
  const rows = items.map((it) => ({ skillId: String(it?.skillId ?? ""), weight: Number(it?.weight) }));
  if (rows.some((r) => !SKILL_ID_PATTERN.test(r.skillId)) || new Set(rows.map((r) => r.skillId)).size !== rows.length) {
    return { ok: false, message: "A skill can be on a roadmap once. Refresh the page and try again." };
  }
  const check = checkWeights(rows.map((r) => r.weight));
  if (!check.ok) return { ok: false, message: `Not saved. ${check.message}` };
  if (isTestMode) return { ok: true, message: "Test mode: nothing was saved." };

  const db = await createClient();
  const saved = await db
    .from("job_role_skills")
    .upsert(rows.map((r, i) => ({ job_role_id: roleId, skill_id: r.skillId, position: i + 1, weight: r.weight })), { onConflict: "job_role_id,skill_id" });
  if (saved.error) return { ok: false, message: saveMessage(saved.error) };
  const removed = await db.from("job_role_skills").delete().eq("job_role_id", roleId).not("skill_id", "in", `(${rows.map((r) => r.skillId).join(",")})`);

  revalidatePath("/admin/roles");
  revalidatePath(`/admin/roles/${roleId}`);
  revalidatePath("/admin/skills");
  if (removed.error) {
    return { ok: false, message: `Saved the new weights, but couldn’t take the removed skills off the roadmap (${removed.error.message}). The total may now be over 100: save again.` };
  }
  return { ok: true, message: "Saved. Readiness % uses these weights from now on." };
}
