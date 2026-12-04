import "server-only";

import { demoMicroProjects } from "./demo/portal";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type MicroProjectStatus = "draft" | "open" | "closed";
export type MicroProject = {
  id: string;
  ownerId: string;
  title: string;
  summary: string;
  description: string;
  requiredSkillIds: string[];
  requiredSkills: string[];
  status: MicroProjectStatus;
  applicationCount: number;
};

type ProjectRow = {
  id: string;
  owner_id: string;
  title: string;
  summary: string;
  description: string;
  micro_project_skills: { skill_id: string; skills: { name: string } }[];
  status: MicroProjectStatus;
};
type ApplicationRow = { project_id: string };
export type MicroProjectSkill = { id: string; name: string };
export type MentorApplication = {
  id: string;
  projectId: string;
  projectTitle: string;
  studentName: string;
  message: string;
  status: "applied" | "accepted" | "rejected" | "withdrawn" | "completed";
};

const testSkills: MicroProjectSkill[] = [
  { id: "html_css", name: "HTML and CSS" }, { id: "javascript", name: "JavaScript" },
  { id: "typescript", name: "TypeScript" }, { id: "react", name: "React" },
  { id: "nodejs", name: "Node.js" }, { id: "git", name: "Git" },
  { id: "sql", name: "SQL" }, { id: "python", name: "Python" },
  { id: "data_vis", name: "Data visualisation" }, { id: "testing", name: "Testing" },
];

async function getProjects(ownerIds: string[]): Promise<MicroProject[]> {
  if (isTestMode) {
    return demoMicroProjects
      .filter((project) => ownerIds.includes(project.ownerId))
      .map(({ applications, requiredSkillIds, ...project }) => ({
        ...project,
        description: project.summary,
        requiredSkillIds,
        applicationCount: applications,
      }));
  }
  if (ownerIds.length === 0) return [];

  const client = await createClient();
  const { data, error } = await client
    .from("micro_projects")
    .select("id, owner_id, title, summary, description, status, micro_project_skills (skill_id, skills (name))")
    .in("owner_id", ownerIds)
    .order("created_at", { ascending: false })
    .overrideTypes<ProjectRow[], { merge: false }>();
  if (error) throw new Error("Couldn’t load micro-projects. Refresh to try again.");

  const ids = data.map((project) => project.id);
  const { data: applications, error: applicationsError } = ids.length
    ? await client.from("applications").select("project_id").in("project_id", ids).overrideTypes<ApplicationRow[], { merge: false }>()
    : { data: [] as ApplicationRow[], error: null };
  if (applicationsError) throw new Error("Couldn’t load application counts. Refresh to try again.");
  const counts = new Map<string, number>();
  for (const application of applications) counts.set(application.project_id, (counts.get(application.project_id) ?? 0) + 1);

  return data.map((project) => ({
    id: project.id,
    ownerId: project.owner_id,
    title: project.title,
    summary: project.summary,
    description: project.description,
    requiredSkillIds: project.micro_project_skills.map((projectSkill) => projectSkill.skill_id),
    requiredSkills: project.micro_project_skills.map((projectSkill) => projectSkill.skills.name),
    status: project.status,
    applicationCount: counts.get(project.id) ?? 0,
  }));
}

/** Projects created by the company's mentors; the company can inspect, but not edit, them. */
export async function getCompanyMicroProjects(mentorIds: string[]): Promise<MicroProject[]> {
  return getProjects(mentorIds);
}

/** Projects owned by the signed-in mentor. */
export async function getMentorMicroProjects(mentorId: string): Promise<MicroProject[]> {
  return getProjects([mentorId]);
}

export async function getMicroProjectSkills(): Promise<MicroProjectSkill[]> {
  if (isTestMode) return testSkills;
  const { data, error } = await (await createClient()).from("skills").select("id, name").order("name");
  if (error) throw new Error("Couldn’t load the skill catalogue. Refresh to try again.");
  return data;
}

export async function getMentorApplications(mentorId: string, projects: MicroProject[]): Promise<MentorApplication[]> {
  if (isTestMode) {
    const project = projects.find((item) => item.id.endsWith("d1"));
    return project ? [
      { id: "00000000-0000-4000-8000-0000000000e1", projectId: project.id, projectTitle: project.title, studentName: "Aina Sofea", message: "I would like to build this project and get feedback.", status: "applied" },
      { id: "00000000-0000-4000-8000-0000000000e2", projectId: project.id, projectTitle: project.title, studentName: "Hariz Zul", message: "I have practised the listed skills and am ready to apply.", status: "applied" },
    ] : [];
  }
  if (!projects.length) return [];

  const client = await createClient();
  const { data, error } = await client
    .from("applications")
    .select("id, owner_id, project_id, status, message, micro_projects!inner (owner_id, title)")
    .eq("micro_projects.owner_id", mentorId)
    .order("created_at", { ascending: false })
    .overrideTypes<Array<{ id: string; owner_id: string; project_id: string; status: MentorApplication["status"]; message: string; micro_projects: { owner_id: string; title: string } }>, { merge: false }>();
  if (error) throw new Error("Couldn’t load student applications. Refresh to try again.");
  const ownerIds = [...new Set(data.map((row) => row.owner_id))];
  const { data: students, error: studentsError } = ownerIds.length
    ? await client.from("profiles").select("id, full_name").in("id", ownerIds)
    : { data: [], error: null };
  if (studentsError) throw new Error("Couldn’t load applicant names. Refresh to try again.");
  const names = new Map(students.map((student) => [student.id, student.full_name]));
  return data.map((row) => ({
    id: row.id, projectId: row.project_id, projectTitle: row.micro_projects.title,
    studentName: names.get(row.owner_id) ?? "Student", message: row.message, status: row.status,
  }));
}
