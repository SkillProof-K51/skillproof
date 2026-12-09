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
  places: number;
  durationWeeks: number;
  deliverables: string[];
  rubric: string[];
  status: MicroProjectStatus;
}): Promise<MicroProjectActionResult> {
  const mentor = await requireAccount(["mentor"]);
  const title = input.title.trim();
  const summary = input.summary.trim();
  const description = input.description.trim();
  const requiredSkillIds = [...new Set(input.requiredSkillIds)];
  if (!validStatuses.includes(input.status)) return { ok: false, message: "Choose a valid project status." };
  if (!title || title.length > 120) return { ok: false, message: "Enter a project title of up to 120 characters." };
  if (!summary || summary.length > 240) return { ok: false, message: "Enter a summary of up to 240 characters." };
  if (description.length > 4000) return { ok: false, message: "The description must be 4,000 characters or less." };
  if (!requiredSkillIds.length) return { ok: false, message: "Choose at least one required skill." };
  if (requiredSkillIds.length > 3) return { ok: false, message: "Choose no more than three required skills." };
  if (!Number.isInteger(input.places) || input.places < 1 || input.places > 100) return { ok: false, message: "Places must be a whole number from 1 to 100." };
  if (!Number.isInteger(input.durationWeeks) || input.durationWeeks < 1 || input.durationWeeks > 52) return { ok: false, message: "Length must be between 1 and 52 weeks." };
  const deliverables = input.deliverables.map((item) => item.trim()).filter(Boolean);
  const rubric = input.rubric.map((item) => item.trim());
  if (!deliverables.length || deliverables.length > 5 || deliverables.some((item) => item.length > 240)) return { ok: false, message: "Add 1–5 deliverables, each 240 characters or fewer." };
  if (rubric.length !== 5 || rubric.some((item) => !item || item.length > 160)) return { ok: false, message: "Enter all five rubric criteria (160 characters or fewer each)." };
  if (isTestMode) return { ok: true, message: "TEST MODE: this project change was not saved." };

  const client = await createClient();
  const initialStatus = input.status === "open" ? "draft" : input.status;
  const values = { title, summary, description, places: input.places, duration_weeks: input.durationWeeks, deliverables, rubric };
  const projectResult = input.id
    ? await client.from("micro_projects").update({ ...values, status: initialStatus }).eq("id", input.id).eq("owner_id", mentor.id).select("id").maybeSingle()
    : await client.from("micro_projects").insert({ ...values, status: "draft", owner_id: mentor.id }).select("id").single();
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

  if (input.status !== initialStatus) {
    const { error: statusError } = await client.from("micro_projects").update({ status: input.status }).eq("id", projectId).eq("owner_id", mentor.id);
    if (statusError) return { ok: false, message: "The project details were saved, but its status could not be updated. Refresh and try again." };
  }

  revalidatePath("/mentor/micro-projects");
  revalidatePath("/company/micro-projects");
  return { ok: true, message: input.id ? "Project updated." : input.status === "open" ? "Project published for applications." : "Project saved as a draft." };
}

export async function setMicroProjectStatus(id: string, status: MicroProjectStatus): Promise<MicroProjectActionResult> {
  const mentor = await requireAccount(["mentor"]);
  if (!validStatuses.includes(status)) return { ok: false, message: "Choose a valid project status." };
  if (isTestMode) return { ok: true, message: "TEST MODE: this status change was not saved." };
  const { data, error } = await (await createClient()).from("micro_projects").update({ status })
    .eq("id", id).eq("owner_id", mentor.id).select("id").maybeSingle();
  if (error?.code === "23514") return { ok: false, message: "Add at least one required skill before opening a project." };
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
  if (error?.code === "23514") {
    if (decision === "accepted" && error.message.toLowerCase().includes("this project has no places left")) {
      return { ok: false, message: "This project has no places left. Close it to stop new applications." };
    }
    return { ok: false, message: "That application can no longer be decided from its current status." };
  }
  if (error || !data) return { ok: false, message: "Couldn’t update this application. Refresh and try again." };
  revalidatePath("/mentor/micro-projects");
  revalidatePath("/company/micro-projects");
  return { ok: true, message: decision === "accepted" ? "Application accepted." : "Application rejected." };
}

export async function submitMicroProjectRating(id: string, scores: number[], comment: string): Promise<MicroProjectActionResult> {
  await requireAccount(["mentor"]);
  if (scores.length !== 5 || scores.some((score) => !Number.isInteger(score) || score < 1 || score > 5)) {
    return { ok: false, message: "Choose a score from 1 to 5 for every rubric line." };
  }
  if (comment.length > 2000) return { ok: false, message: "Keep the comment to 2,000 characters or fewer." };
  if (isTestMode) return { ok: true, message: "TEST MODE: this sample rating was not saved." };
  const { error } = await (await createClient()).rpc("submit_micro_project_rating", {
    p_deliverable_id: id, p_scores: scores, p_comment: comment.trim(),
  });
  if (error) return { ok: false, message: error.message.includes("required skill")
    ? "This student needs to practise every required skill before a passing rating can verify them."
    : "Couldn’t save the rating. Refresh and try again." };
  revalidatePath("/mentor/micro-projects");
  revalidatePath("/mentor/ratings");
  revalidatePath("/company/reports/completion");
  return { ok: true, message: "Rating saved. Skill status and passport evidence were updated." };
}

/** A company owns the brief and assigns its project to one of its linked mentors. */
export async function createCompanyMicroProject(input: {
  mentorId: string;
  title: string;
  description: string;
  requiredSkillIds: string[];
  places: number;
  durationWeeks: number;
  deliverables: string[];
  rubric: string[];
  publish: boolean;
}): Promise<MicroProjectActionResult> {
  await requireAccount(["company"]);
  const title = input.title.trim();
  const description = input.description.trim();
  const summary = description.slice(0, 240);
  const skills = [...new Set(input.requiredSkillIds)];
  const deliverables = input.deliverables.map((item) => item.trim()).filter(Boolean);
  const rubric = input.rubric.map((item) => item.trim());
  if (!title || title.length > 120) return { ok: false, message: "Enter a project title of up to 120 characters." };
  if (!description || description.length > 4000) return { ok: false, message: "Describe what students will build." };
  if (!skills.length || skills.length > 3) return { ok: false, message: "Choose between one and three required skills." };
  if (!Number.isInteger(input.places) || input.places < 1 || input.places > 100) return { ok: false, message: "Places must be a whole number from 1 to 100." };
  if (!Number.isInteger(input.durationWeeks) || input.durationWeeks < 1 || input.durationWeeks > 52) return { ok: false, message: "Length must be between 1 and 52 weeks." };
  if (!deliverables.length || deliverables.length > 5 || deliverables.some((item) => item.length > 240)) return { ok: false, message: "Add 1–5 hand-in requirements, each 240 characters or fewer." };
  if (rubric.length !== 5 || rubric.some((item) => !item || item.length > 160)) return { ok: false, message: "Enter all five rubric criteria." };
  if (isTestMode) return { ok: true, message: "TEST MODE: this example project was not saved." };

  const client = await createClient();
  const { data: mentor, error: mentorError } = await client.from("mentors").select("id").eq("id", input.mentorId).maybeSingle();
  if (mentorError || !mentor) return { ok: false, message: "Choose a mentor from your company." };
  const { data: project, error: projectError } = await client.from("micro_projects").insert({
    owner_id: input.mentorId, title, summary, description, status: "draft", places: input.places,
    duration_weeks: input.durationWeeks, deliverables, rubric,
  }).select("id").single();
  if (projectError || !project) return { ok: false, message: "Couldn’t save the project. Check the details and try again." };
  const { error: skillsError } = await client.from("micro_project_skills").insert(skills.map((skill_id) => ({ project_id: project.id, skill_id })));
  if (skillsError) return { ok: false, message: "The project is saved as a draft, but its required skills could not be saved." };
  if (input.publish) {
    const { error: statusError } = await client.from("micro_projects").update({ status: "open" }).eq("id", project.id);
    if (statusError) return { ok: false, message: "The project is saved as a draft, but could not be published." };
  }
  revalidatePath("/company/micro-projects");
  revalidatePath("/mentor/micro-projects");
  return { ok: true, message: input.publish ? "Micro-project published." : "Micro-project saved as a draft." };
}
