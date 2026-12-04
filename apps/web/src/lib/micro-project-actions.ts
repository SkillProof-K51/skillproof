"use server";

import { revalidatePath } from "next/cache";

import { requireAccount } from "./account";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";
import type { MicroProjectStatus } from "./micro-projects";

export type MicroProjectActionResult = { ok: boolean; message: string };

const validStatuses: MicroProjectStatus[] = ["draft", "open", "closed"];

/** Create or update a mentor-owned project and replace its skill links. */
export async function saveMicroProject(input: {
  id?: string;
  title: string;
  summary: string;
  description: string;
  requiredSkillIds: string[];
}): Promise<MicroProjectActionResult> {
  const mentor = await requireAccount(["mentor"]);
  const title = input.title.trim();
  const summary = input.summary.trim();
  const description = input.description.trim();
  const requiredSkillIds = [...new Set(input.requiredSkillIds)];
  if (!title || title.length > 120) return { ok: false, message: "Enter a project title of up to 120 characters." };
  if (!summary || summary.length > 240) return { ok: false, message: "Enter a summary of up to 240 characters." };
  if (description.length > 4000) return { ok: false, message: "The description must be 4,000 characters or less." };
  if (!requiredSkillIds.length) return { ok: false, message: "Choose at least one required skill." };
  if (isTestMode) return { ok: true, message: "TEST MODE: this project change was not saved." };

  const client = await createClient();
  const values = { title, summary, description };
  const projectResult = input.id
    ? await client.from("micro_projects").update(values).eq("id", input.id).eq("owner_id", mentor.id).select("id").maybeSingle()
    : await client.from("micro_projects").insert({ ...values, owner_id: mentor.id }).select("id").single();
  if (projectResult.error || !projectResult.data) return { ok: false, message: "Couldn’t save the project. Check the details and try again." };

  const projectId = projectResult.data.id;
  const { error: skillsError } = await client.from("micro_project_skills")
    .upsert(requiredSkillIds.map((skill_id) => ({ project_id: projectId, skill_id })), { onConflict: "project_id,skill_id", ignoreDuplicates: true });
  if (skillsError) return { ok: false, message: "The project was saved, but its skills could not be updated. Refresh and try again." };
  const deleteSkills = client.from("micro_project_skills").delete().eq("project_id", projectId);
  const { error: deleteError } = requiredSkillIds.length
    ? await deleteSkills.not("skill_id", "in", `(${requiredSkillIds.join(",")})`)
    : await deleteSkills;
  if (deleteError) return { ok: false, message: "The project was saved, but its skills could not be updated. Refresh and try again." };

  revalidatePath("/mentor/micro-projects");
  revalidatePath("/company/micro-projects");
  return { ok: true, message: input.id ? "Project updated." : "Project created." };
}

export async function setMicroProjectStatus(id: string, status: MicroProjectStatus): Promise<MicroProjectActionResult> {
  const mentor = await requireAccount(["mentor"]);
  if (!validStatuses.includes(status)) return { ok: false, message: "Choose a valid project status." };
  if (isTestMode) return { ok: true, message: "TEST MODE: this status change was not saved." };
  const { data, error } = await (await createClient()).from("micro_projects").update({ status })
    .eq("id", id).eq("owner_id", mentor.id).select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "Couldn’t update the project status. Refresh and try again." };
  revalidatePath("/mentor/micro-projects");
  revalidatePath("/company/micro-projects");
  return { ok: true, message: status === "open" ? "Project opened for applications." : status === "closed" ? "Project closed." : "Project saved as a draft." };
}

export async function deleteMicroProject(id: string): Promise<MicroProjectActionResult> {
  const mentor = await requireAccount(["mentor"]);
  if (isTestMode) return { ok: true, message: "TEST MODE: this project was not deleted." };
  const { data, error } = await (await createClient()).from("micro_projects").delete()
    .eq("id", id).eq("owner_id", mentor.id).select("id");
  if (error?.code === "23001") return { ok: false, message: "This project has applications. Close it to stop new applications; its records are kept." };
  if (error) return { ok: false, message: "Couldn’t delete this project. Refresh and try again." };
  if (!data.length) return { ok: false, message: "This project is no longer available to delete." };
  revalidatePath("/mentor/micro-projects");
  revalidatePath("/company/micro-projects");
  return { ok: true, message: "Project deleted." };
}

export async function decideMicroProjectApplication(id: string, decision: "accepted" | "rejected"): Promise<MicroProjectActionResult> {
  await requireAccount(["mentor"]);
  if (isTestMode) return { ok: true, message: `TEST MODE: this application was not ${decision}.` };
  const { data, error } = await (await createClient()).from("applications").update({ status: decision })
    .eq("id", id).eq("status", "applied").select("id").maybeSingle();
  if (error?.code === "23514") return { ok: false, message: "That application can no longer be decided from its current status." };
  if (error || !data) return { ok: false, message: "Couldn’t update this application. Refresh and try again." };
  revalidatePath("/mentor/micro-projects");
  revalidatePath("/company/micro-projects");
  return { ok: true, message: decision === "accepted" ? "Application accepted." : "Application rejected." };
}
