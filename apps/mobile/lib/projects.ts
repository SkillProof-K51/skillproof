import { demoAppliedProjectCard, demoCompletedProjectCard, demoProjects, type Project } from "./demo/projects";
import { fit, type SkillStatus } from "./fitEngine";
import { supabase } from "./supabase";
import { isTestMode } from "./testMode";

/** Returns sample projects in TEST MODE; live project queries will be added after schema review. */
export function getProjects(): Project[] | null {
  return isTestMode ? demoProjects : null;
}

/** One project for its detail route, or null when it isn't available. */
export function getProject(projectId: string): Project | null {
  return getProjects()?.find((project) => project.id === projectId) ?? null;
}

type ProjectRow = {
  id: string;
  title: string;
  summary: string;
  description: string;
  micro_project_skills: { skill_id: string; skills: { name: string } | null }[];
};

/** Student-facing open briefs, ranked by Fit. Other project workflow data is owned by Module 4. */
export async function loadProjectMatches(projectIds?: readonly string[]): Promise<Project[]> {
  if (projectIds?.length === 0) return [];
  if (isTestMode) {
    return demoProjects.filter(({ id }) => !projectIds || projectIds.includes(id)).sort((a, b) => b.fitPercent - a.fitPercent);
  }
  const client = supabase();
  const { data: { user }, error: authError } = await client.auth.getUser();
  if (authError || !user) throw new Error("Sign in again to view your project matches.");
  const projects = client.from("micro_projects")
    .select("id, title, summary, description, micro_project_skills(skill_id, skills(name))")
    .eq("status", "open").order("title");
  const matchingProjects = projectIds ? projects.in("id", projectIds) : projects;
  const [briefs, progress] = await Promise.all([
    matchingProjects.overrideTypes<ProjectRow[], { merge: false }>(),
    client.from("student_skills").select("skill_id, status").eq("student_id", user.id)
      .overrideTypes<{ skill_id: string; status: SkillStatus }[], { merge: false }>(),
  ]);
  if (briefs.error || progress.error) throw new Error("Couldn't load project matches. Check your connection and try again.");
  const statuses = new Map(progress.data.map(({ skill_id, status }) => [skill_id, status]));
  return briefs.data.map((row): Project => {
    const requiredSkills = row.micro_project_skills.map(({ skill_id, skills }) => ({
      id: skill_id, name: skills?.name ?? skill_id, status: statuses.get(skill_id) ?? "not_yet",
    } as const));
    return {
      id: row.id, title: row.title, summary: row.summary, description: row.description,
      requiredSkills,
      fitPercent: fit(requiredSkills.map(({ id }) => id), statuses),
      skillsLabel: requiredSkills.map(({ name }) => name).join(" · "),
      lockedBy: requiredSkills.find(({ status }) => status === "not_yet")?.name,
      partner: "", duration: "", mentor: "", mentorInitials: "", mentorRole: "", deliverables: [], rubric: [],
    };
  }).sort((a, b) => b.fitPercent - a.fitPercent);
}

/** Sample Applied / Done cards for the project tab, only in TEST MODE. */
export function getProjectTabExample(tab: "applied" | "done") {
  if (!isTestMode) return null;
  return tab === "applied" ? demoAppliedProjectCard : demoCompletedProjectCard;
}

/** The demo Apply action is explicit: it never records an application or claims that it did. */
export function applyToProject(projectId: string): { submitted: false } {
  if (!isTestMode) {
    throw new Error("Project applications are not connected outside TEST MODE.");
  }

  const project = getProject(projectId);
  if (!project) throw new Error("This project is no longer available.");
  if (project.lockedBy) throw new Error(`${project.lockedBy} must be Practised before you can apply.`);

  return { submitted: false };
}
