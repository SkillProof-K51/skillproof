import { demoAppliedProjectCard, demoCompletedProjectCard, demoProjects, type Project } from "./demo/projects";
import { fit, type SkillStatus } from "./fitEngine";
import { supabase } from "./supabase";
import { isTestMode } from "./testMode";

export type { Project } from "./demo/projects";

export type ProjectListApplication = {
  id: string;
  projectId: string;
  title: string;
  summary: string;
  status: "applied" | "accepted" | "rejected" | "withdrawn" | "completed";
  createdAt: string;
};

export type ProjectBoardData = {
  projects: Project[];
  applications: ProjectListApplication[];
};

const failed = (what: string, error: { message: string } | null) => {
  if (error) throw new Error(`Couldn’t ${what}: ${error.message}`);
};

async function studentId(): Promise<string> {
  const { data, error } = await supabase().auth.getUser();
  if (error || !data.user) throw new Error("Log in to see projects.");
  return data.user.id;
}

type ProjectRow = {
  id: string;
  title: string;
  summary: string;
  description: string;
  places: number;
  duration_weeks: number;
  deliverables: string[];
  rubric: string[];
  micro_project_skills: { skill_id: string; skills: { name: string } | null }[];
};

async function loadProjectRows({ ids, includeClosed = false }: { ids?: readonly string[]; includeClosed?: boolean } = {}) {
  const db = supabase();
  const me = await studentId();
  const query = db.from("micro_projects")
    .select("id, title, summary, description, places, duration_weeks, deliverables, rubric, micro_project_skills(skill_id, skills(name))")
    .order("created_at", { ascending: false });
  if (!includeClosed) query.eq("status", "open");
  if (ids) query.in("id", ids);
  const [projects, states] = await Promise.all([
    query.overrideTypes<ProjectRow[], { merge: false }>(),
    db.from("student_skills").select("skill_id, status").eq("student_id", me)
      .overrideTypes<{ skill_id: string; status: SkillStatus }[], { merge: false }>(),
  ]);
  failed("load open projects", projects.error);
  failed("load your skill statuses", states.error);
  const statusBySkill = new Map((states.data ?? []).map((row) => [row.skill_id, row.status]));
  return (projects.data ?? []).map((row): Project => {
    const requiredSkills = (row.micro_project_skills ?? []).map(({ skill_id, skills }) => ({
      id: skill_id,
      name: skills?.name ?? skill_id,
      status: statusBySkill.get(skill_id) ?? ("not_yet" as const),
    }));
    const skillNames = requiredSkills.map((skill) => skill.name);
    const lockedBy = requiredSkills.find((skill) => skill.status === "not_yet")?.name;
    return {
      id: row.id,
      title: row.title,
      summary: row.summary,
      fitPercent: fit(requiredSkills.map(({ id }) => id), statusBySkill),
      description: row.description,
      duration: `${row.duration_weeks} ${row.duration_weeks === 1 ? "week" : "weeks"}`,
      skillsLabel: skillNames.length ? `Skills: ${skillNames.join(" · ")}` : "No required skills listed",
      lockedBy,
      requiredSkills,
      deliverables: row.deliverables,
      rubric: row.rubric,
    };
  }).sort((a, b) => b.fitPercent - a.fitPercent);
}

/** Open projects, optionally restricted to IDs in the student's saved list. */
export async function loadProjectMatches(ids?: readonly string[]): Promise<Project[]> {
  if (ids?.length === 0) return [];
  if (isTestMode) return demoProjects.filter(({ id }) => !ids || ids.includes(id)).sort((a, b) => b.fitPercent - a.fitPercent);
  return loadProjectRows({ ids });
}

/** Open projects plus this student's real applications. */
export async function getProjectBoardData(): Promise<ProjectBoardData> {
  if (isTestMode) return { projects: await loadProjectMatches(), applications: [] };
  const [projects, me] = await Promise.all([loadProjectMatches(), studentId()]);
  const { data, error } = await supabase().from("applications")
    .select("id, project_id, status, created_at, micro_projects(title, summary)")
    .eq("owner_id", me)
    .order("created_at", { ascending: false })
    .overrideTypes<{ id: string; project_id: string; status: ProjectListApplication["status"]; created_at: string; micro_projects: { title: string; summary: string } | null }[], { merge: false }>();
  failed("load your applications", error);
  return {
    projects,
    applications: (data ?? []).flatMap((row) => row.micro_projects ? [{
      id: row.id,
      projectId: row.project_id,
      title: row.micro_projects.title,
      summary: row.micro_projects.summary,
      status: row.status,
      createdAt: row.created_at,
    }] : []),
  };
}

async function withProjectContact(projectId: string, project: Project | null): Promise<Project | null> {
  if (!project) return null;
  const { data, error } = await supabase().rpc("m4_project_contact", { p_project_id: projectId })
    .maybeSingle<{ mentor_name: string; mentor_job_title: string; company_name: string }>();
  failed("load the project mentor", error);
  return data ? {
    ...project,
    mentor: data.mentor_name,
    mentorInitials: data.mentor_name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
    mentorRole: data.mentor_job_title,
    partner: data.company_name,
  } : project;
}

/** One open project for its detail route, or null when it is unavailable. */
export async function getProject(projectId: string): Promise<Project | null> {
  if (isTestMode) return demoProjects.find((project) => project.id === projectId) ?? null;
  const project = (await loadProjectMatches([projectId]))[0] ?? null;
  return withProjectContact(projectId, project);
}

/** Project details tied to the student's own application, including a project that has since closed. */
export async function getProjectForApplication(projectId: string): Promise<Project | null> {
  if (isTestMode) return demoProjects.find((project) => project.id === projectId) ?? null;
  const project = (await loadProjectRows({ ids: [projectId], includeClosed: true }))[0] ?? null;
  return withProjectContact(projectId, project);
}

/** Sample Applied / Done cards for the project tab, only in TEST MODE. */
export function getProjectTabExample(tab: "applied" | "done") {
  if (!isTestMode) return null;
  return tab === "applied" ? demoAppliedProjectCard : demoCompletedProjectCard;
}

/** The demo Apply action is explicit: it never records an application or claims that it did. */
export async function applyToProject(projectId: string, message = ""): Promise<{ submitted: boolean; applicationId?: string }> {
  if (isTestMode) {
    const project = demoProjects.find((item) => item.id === projectId);
    if (!project) throw new Error("This project is no longer available.");
    if (project.lockedBy) throw new Error(`${project.lockedBy} must be Practised before you can apply.`);
    return { submitted: false };
  }
  const owner_id = await studentId();
  const { data, error } = await supabase().from("applications")
    .insert({ owner_id, project_id: projectId, message: message.trim() })
    .select("id")
    .single();
  failed("send your application", error);
  if (!data) throw new Error("Your application was not saved. Try again.");
  return { submitted: true, applicationId: data.id };
}
