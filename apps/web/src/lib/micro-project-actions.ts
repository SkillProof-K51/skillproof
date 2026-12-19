"use server";

import { revalidatePath } from "next/cache";

import { requireAccount } from "./account";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type MicroProjectActionResult = { ok: boolean; message: string };

export type CompanyMicroProjectInput = {
  mentorId: string;
  title: string;
  description: string;
  requiredSkillIds: string[];
  places: number;
  durationWeeks: number;
  deliverables: string[];
  rubric: string[];
  publish: boolean;
};

type NormalizedMicroProject = {
  title: string; description: string; summary: string; skills: string[]; deliverables: string[]; rubric: string[];
};

/** Checks a company's brief once for create and update; returns the error to show, or the trimmed values. */
function normalizeCompanyMicroProject(input: CompanyMicroProjectInput): { error: string } | { data: NormalizedMicroProject } {
  const title = input.title.trim();
  const description = input.description.trim();
  const skills = [...new Set(input.requiredSkillIds)];
  const deliverables = input.deliverables.map((item) => item.trim()).filter(Boolean);
  const rubric = input.rubric.map((item) => item.trim());
  if (!title || title.length > 120) return { error: "Enter a project title of up to 120 characters." };
  if (!description || description.length > 4000) return { error: "Describe what students will build." };
  if (!skills.length || skills.length > 3) return { error: "Choose between one and three required skills." };
  if (!Number.isInteger(input.places) || input.places < 1 || input.places > 100) return { error: "Places must be a whole number from 1 to 100." };
  if (!Number.isInteger(input.durationWeeks) || input.durationWeeks < 1 || input.durationWeeks > 52) return { error: "Length must be between 1 and 52 weeks." };
  if (!deliverables.length || deliverables.length > 5 || deliverables.some((item) => item.length > 240)) return { error: "Add 1–5 hand-in requirements, each 240 characters or fewer." };
  if (rubric.length !== 5 || rubric.some((item) => !item || item.length > 160)) return { error: "Enter all five rubric criteria." };
  return { data: { title, description, summary: description.slice(0, 240), skills, deliverables, rubric } };
}

async function replaceProjectSkills(projectId: string, skills: string[]) {
  const client = await createClient();
  const { data: knownSkills, error: readError } = await client.from("skills").select("id").in("id", skills);
  if (readError || knownSkills.length !== skills.length) return false;
  const { error: deleteError } = await client.from("micro_project_skills").delete().eq("project_id", projectId);
  if (deleteError) return false;
  const { error: insertError } = await client.from("micro_project_skills").insert(skills.map((skill_id) => ({ project_id: projectId, skill_id })));
  return !insertError;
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

/** A company may revise its own draft and then publish it; live briefs are immutable. */
export async function updateCompanyMicroProject(id: string, input: CompanyMicroProjectInput): Promise<MicroProjectActionResult> {
  await requireAccount(["company"]);
  const normalized = normalizeCompanyMicroProject(input);
  if ("error" in normalized) return { ok: false, message: normalized.error };
  if (isTestMode) return { ok: true, message: "TEST MODE: this project change was not saved." };

  const client = await createClient();
  const { data: mentor, error: mentorError } = await client.from("mentors").select("id").eq("id", input.mentorId).maybeSingle();
  if (mentorError || !mentor) return { ok: false, message: "Choose a mentor from your company." };
  const { skills, ...projectValues } = normalized.data;
  const { data: project, error } = await client.from("micro_projects").update({
    owner_id: input.mentorId,
    ...projectValues,
    status: "draft",
    places: input.places,
    duration_weeks: input.durationWeeks,
  }).eq("id", id).eq("status", "draft").select("id").maybeSingle();
  if (error || !project) return { ok: false, message: "Only your draft projects can be edited. Refresh and try again." };
  if (!(await replaceProjectSkills(id, skills))) return { ok: false, message: "The project was updated, but its skills could not be updated. Refresh and try again." };

  if (input.publish) {
    const { error: publishError } = await client.from("micro_projects").update({ status: "open" }).eq("id", id).eq("status", "draft");
    if (publishError) return { ok: false, message: "The draft was updated, but could not be published. Refresh and try again." };
  }
  revalidatePath("/company/micro-projects");
  revalidatePath("/mentor/micro-projects");
  return { ok: true, message: input.publish ? "Micro-project updated and published." : "Draft updated." };
}

/** Closing a published brief stops new applications while accepted students can finish. */
export async function closeCompanyMicroProject(id: string): Promise<MicroProjectActionResult> {
  await requireAccount(["company"]);
  if (isTestMode) return { ok: true, message: "TEST MODE: this project was not closed to applications." };
  const { data, error } = await (await createClient()).from("micro_projects").update({ status: "closed" })
    .eq("id", id).eq("status", "open").select("id").maybeSingle();
  if (error || !data) return { ok: false, message: "Couldn’t close this project to applications. Refresh and try again." };
  revalidatePath("/company/micro-projects");
  revalidatePath("/mentor/micro-projects");
  revalidatePath("/projects");
  return { ok: true, message: "Project closed to new applications." };
}

/** Companies may delete their own drafts; published projects are closed instead. */
export async function deleteCompanyMicroProject(id: string): Promise<MicroProjectActionResult> {
  await requireAccount(["company"]);
  if (isTestMode) return { ok: true, message: "TEST MODE: this draft was not deleted." };
  const { data, error } = await (await createClient()).from("micro_projects").delete()
    .eq("id", id).eq("status", "draft").select("id").maybeSingle();
  if (error?.code === "23001") return { ok: false, message: "A draft with applications cannot be deleted. Close the project instead." };
  if (error || !data) return { ok: false, message: "Only your draft projects can be deleted. Refresh and try again." };
  revalidatePath("/company/micro-projects");
  revalidatePath("/mentor/micro-projects");
  return { ok: true, message: "Draft deleted." };
}
