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
  waitingApplicationCount: number;
  acceptedApplicationCount: number;
  places: number;
  durationWeeks: number;
  deliverables: string[];
  rubric: string[];
};

type ProjectRow = {
  id: string;
  owner_id: string;
  title: string;
  summary: string;
  description: string;
  micro_project_skills: { skill_id: string; skills: { name: string } }[];
  status: MicroProjectStatus;
  places: number;
  duration_weeks: number;
  deliverables: string[];
  rubric: string[];
};
type ApplicationRow = { project_id: string; status: "applied" | "accepted" | "rejected" | "withdrawn" | "completed" };
export type MicroProjectSkill = { id: string; name: string };
export type MentorApplication = {
  id: string;
  projectId: string;
  projectTitle: string;
  studentName: string;
  message: string;
  status: "applied" | "accepted" | "rejected" | "withdrawn" | "completed";
  fitPercent?: number;
  passportSummary?: string;
  appliedAt?: string;
  programYear?: string;
};
export type MentorDeliverable = {
  id: string;
  applicationId: string;
  projectTitle: string;
  studentName: string;
  attempt: number;
  link: string;
  reflection: string;
  handedInAt: string;
  rubric: string[];
  rating: { scores: number[]; score: number; comment: string } | null;
};
export type CompanyProjectReport = {
  projectId: string; title: string; ratings: number; accepted: number; finished: number; verified: number;
  averageRating: number | null; revising: number; awaitingRating: number;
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
      .map(({ applications, requiredSkillIds, accepted, waiting, ...project }) => ({
        ...project,
        description: project.summary,
        requiredSkillIds,
        applicationCount: applications,
        waitingApplicationCount: waiting,
        acceptedApplicationCount: accepted,
        places: project.places,
        durationWeeks: 2,
        deliverables: ["A live link or public repository", "A reflection of up to 150 words"],
        rubric: ["Works on a phone and a laptop", "Clean, readable components", "Works as described", "Matches the brief", "Explains what was learned"],
      }));
  }
  if (ownerIds.length === 0) return [];

  const client = await createClient();
  const { data, error } = await client
    .from("micro_projects")
    .select("id, owner_id, title, summary, description, status, places, duration_weeks, deliverables, rubric, micro_project_skills (skill_id, skills (name))")
    .in("owner_id", ownerIds)
    .order("created_at", { ascending: false })
    .overrideTypes<ProjectRow[], { merge: false }>();
  if (error) throw new Error("Couldn’t load micro-projects. Refresh to try again.");

  const ids = data.map((project) => project.id);
  const { data: applications, error: applicationsError } = ids.length
    ? await client.from("applications").select("project_id, status").in("project_id", ids).overrideTypes<ApplicationRow[], { merge: false }>()
    : { data: [] as ApplicationRow[], error: null };
  if (applicationsError) throw new Error("Couldn’t load application counts. Refresh to try again.");
  const counts = new Map<string, number>();
  const waiting = new Map<string, number>();
  const accepted = new Map<string, number>();
  for (const application of applications) {
    counts.set(application.project_id, (counts.get(application.project_id) ?? 0) + 1);
    if (application.status === "applied") waiting.set(application.project_id, (waiting.get(application.project_id) ?? 0) + 1);
    if (application.status === "accepted" || application.status === "completed") accepted.set(application.project_id, (accepted.get(application.project_id) ?? 0) + 1);
  }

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
    waitingApplicationCount: waiting.get(project.id) ?? 0,
    acceptedApplicationCount: accepted.get(project.id) ?? 0,
    places: project.places,
    durationWeeks: project.duration_weeks,
    deliverables: project.deliverables,
    rubric: project.rubric,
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
      { id: "00000000-0000-4000-8000-0000000000e1", projectId: project.id, projectTitle: project.title, studentName: "Aina Sofea", message: "I’d like to build a booking form that a real café could use, and get feedback on my React.", status: "applied", fitPercent: 86, passportSummary: "3 Verified · 2 Practised", appliedAt: "29 Oct", programYear: "BITS · Year 2" },
      { id: "00000000-0000-4000-8000-0000000000e2", projectId: project.id, projectTitle: project.title, studentName: "Danial Lim", message: "I built my club’s website in React and want a mentor’s eye on it.", status: "applied", fitPercent: 81, passportSummary: "2 Verified · 3 Practised", appliedAt: "28 Oct", programYear: "BITS · Year 3" },
      { id: "00000000-0000-4000-8000-0000000000e3", projectId: project.id, projectTitle: project.title, studentName: "Nurul Huda", message: "", status: "applied", fitPercent: 74, passportSummary: "1 Verified · 4 Practised", appliedAt: "28 Oct", programYear: "BITM · Year 2" },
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

/** Hand-ins awaiting the owning mentor's rating, plus already rated items for review. */
export async function getMentorDeliverables(mentorId: string): Promise<MentorDeliverable[]> {
  if (isTestMode) {
    const rubric = ["Works on a phone and a laptop", "Clean, readable components", "The booking form checks its fields", "Close to the café’s brief", "Reflection shows what you learned"];
    const pendingItems: MentorDeliverable[] = [
      { id: "00000000-0000-4000-8000-0000000000f1", applicationId: "00000000-0000-4000-8000-0000000000e1", projectTitle: "Café landing page (sample)", studentName: "Aina Sofea", attempt: 1, link: "https://aina-sofea.github.io/cafe-sinar", reflection: "I built the café’s page in React with a menu, opening hours and a booking form. The hardest part was the form: it now checks the date, the time and the number of people before it sends. I tested it on my phone and on a laptop. If I had another week, I would add a confirmation email and make the menu photos load faster.", handedInAt: "2026-11-11T09:00:00Z", rubric, rating: null },
      { id: "00000000-0000-4000-8000-0000000000f2", applicationId: "00000000-0000-4000-8000-0000000000e2", projectTitle: "Café landing page (sample)", studentName: "Danial Lim", attempt: 1, link: "https://danial-lim.example/cafe", reflection: "I made the menu and booking form responsive and checked the form errors.", handedInAt: "2026-11-12T09:00:00Z", rubric, rating: null },
    ];
    const ratedNames = ["Nurul Huda", "Aina Sofea", "Danial Lim", "Nurul Huda", "Aina Sofea"];
    const ratedProjects = ["Inventory dashboard (sample)", "Order form checks (sample)", "Menu page refresh (sample)", "Inventory dashboard (sample)", "Order form checks (sample)"];
    const ratedItems: MentorDeliverable[] = ratedNames.map((studentName, index) => ({
      id: `00000000-0000-4000-8000-0000000000f${index + 3}`, applicationId: `00000000-0000-4000-8000-0000000000e${index + 3}`,
      projectTitle: ratedProjects[index], studentName, attempt: 1, link: "https://student-work.example/project",
      reflection: "I built the project, tested it on a phone and laptop, and wrote down what I learned.",
      handedInAt: "2026-11-08T09:00:00Z", rubric,
      rating: { scores: [4, 4, 4, 4, 4], score: [4.1, 3.6, 4.5, 4.1, 3.6][index], comment: "Good work against the project brief." },
    }));
    return [...pendingItems, ...ratedItems];
  }
  const client = await createClient();
  const { data, error } = await client.from("deliverables")
    .select("id, attempt, link, reflection, handed_in_at, applications!inner(id, owner_id, project_id, micro_projects!inner(owner_id, title, rubric)), ratings(scores, verification_score, comment)")
    .eq("applications.micro_projects.owner_id", mentorId).order("handed_in_at", { ascending: false })
    .overrideTypes<Array<{ id: string; attempt: number; link: string; reflection: string; handed_in_at: string; applications: { id: string; owner_id: string; project_id: string; micro_projects: { owner_id: string; title: string; rubric: string[] } }; ratings: { scores: number[]; verification_score: number; comment: string }[] }>, { merge: false }>();
  if (error) throw new Error("Couldn’t load student hand-ins. Refresh to try again.");
  const studentIds = [...new Set(data.map((row) => row.applications.owner_id))];
  const { data: profiles, error: profilesError } = studentIds.length
    ? await client.from("profiles").select("id, full_name").in("id", studentIds)
    : { data: [], error: null };
  if (profilesError) throw new Error("Couldn’t load student names. Refresh to try again.");
  const names = new Map(profiles.map((row) => [row.id, row.full_name]));
  return data.map((row) => ({
    id: row.id, applicationId: row.applications.id, projectTitle: row.applications.micro_projects.title,
    studentName: names.get(row.applications.owner_id) ?? "Student", attempt: row.attempt,
    link: row.link, reflection: row.reflection, handedInAt: row.handed_in_at,
    rubric: row.applications.micro_projects.rubric,
    rating: row.ratings[0] ? { scores: row.ratings[0].scores, score: row.ratings[0].verification_score, comment: row.ratings[0].comment } : null,
  }));
}

/** Company-only aggregate data is returned by a narrowly scoped database RPC. */
export async function getCompanyMicroProjectReport(): Promise<CompanyProjectReport[]> {
  if (isTestMode) return [
    { projectId: "demo-a", title: "Café landing page (sample)", ratings: 0, accepted: 2, finished: 0, verified: 0, averageRating: null, revising: 0, awaitingRating: 1 },
    { projectId: "demo-b", title: "Inventory dashboard (sample)", ratings: 3, accepted: 3, finished: 3, verified: 3, averageRating: 4.1, revising: 0, awaitingRating: 0 },
    { projectId: "demo-c", title: "Order form checks (sample)", ratings: 4, accepted: 4, finished: 4, verified: 3, averageRating: 3.6, revising: 1, awaitingRating: 0 },
    { projectId: "demo-d", title: "Menu page refresh (sample)", ratings: 2, accepted: 2, finished: 2, verified: 2, averageRating: 4.5, revising: 0, awaitingRating: 0 },
  ];
  const { data, error } = await (await createClient()).rpc("company_micro_project_report");
  if (error) throw new Error("Couldn’t load the completion report. Refresh to try again.");
  type ReportRow = {
    project_id: string; project_title: string; rating_count: number; accepted_count: number; finished_count: number; verified_count: number;
    average_rating: number | null; revising_count: number; awaiting_rating_count: number;
  };
  return ((data ?? []) as ReportRow[]).map((row) => ({ projectId: row.project_id, title: row.project_title, ratings: row.rating_count, accepted: row.accepted_count,
    finished: row.finished_count, verified: row.verified_count, averageRating: row.average_rating,
    revising: row.revising_count, awaitingRating: row.awaiting_rating_count }));
}
