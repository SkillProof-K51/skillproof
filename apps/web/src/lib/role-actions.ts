"use server";

import { revalidatePath } from "next/cache";

import { requireAccount } from "./account";
import { checkWeights } from "./role-weights";
import { SKILL_ID_PATTERN } from "./skill-form";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type RoadmapItem = { skillId: string; weight: number };
export type RoadmapResult = { ok: boolean; message: string };

const ROLE_ID_PATTERN = /^[a-z0-9_]{2,40}$/; // job_roles.id's check

function saveMessage(error: { code?: string; message: string }): string {
  if (error.code === "23503") return "That role or one of those skills no longer exists. Refresh the page and try again.";
  if (error.code === "42501") return "Only an admin can edit a roadmap.";
  if (error.code === "23514") return "A weight is outside 1 to 100.";
  return `Couldn’t save it: ${error.message}`;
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
