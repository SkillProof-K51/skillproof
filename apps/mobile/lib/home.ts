import type { TodaysChallenge } from "./challenges";
import { getChallengesData } from "./challenges";
import { demoHome } from "./demo/home";
import { readiness } from "./fitEngine";
import { getPassportData } from "./passport";
import { getProjectBoardData } from "./projects";
import { supabase } from "./supabase";
import { isTestMode } from "./testMode";
import { getMyAccount } from "./auth";

export type MicroProject = {
  id: string;
  title: string;
  skillsLabel: string;
  fitPercent?: number;
  placesLeft?: number;
  /** Set when the project is locked until this skill is Practised. */
  lockedBy?: string;
};

/** What the Home screen displays. Every number is computed elsewhere (rule 2) — Home only shows it. */
export type HomeData = {
  /** `role` is the target job role ("Web Developer"); `pathLabel` its roadmap's title. */
  student: { firstName: string; initials: string; role: string; pathLabel: string };
  readiness: {
    /** 0–100 integer from the Module 2 fit engine. */
    percent: number;
    /** 0–100 integer: where "ready" starts (the fit engine's line; spec: 70 %, Module 2 may refine). */
    readyAt: number;
    /**
     * The role's roadmap, in order, with each skill's status (Modules 3 and 4 write it; Home reads)
     * and weight — how much it counts toward Readiness, a 0–100 integer from Module 1
     * (`job_role_skills.weight`; a role's weights add up to 100).
     */
    skills: { name: string; status: "not_yet" | "practised" | "verified"; weight: number }[];
  };
  /** null = Module 3 has no challenge for today; the card is hidden. */
  todaysChallenge: TodaysChallenge | null;
  /** Real open projects; project fit scores are omitted until Module 2 supplies matching results. */
  microProjects: MicroProject[];
  /** Counts of the student's skills by status, and the skill most recently Verified (Module 5). */
  passport: { verified: number; practised: number; latestVerified?: string };
};

/**
 * Returns Home data, or null when the signed-in account has no student passport to display.
 * Live values come from the account, roadmap, challenge, project and passport data services.
 */
export async function getHomeData(): Promise<HomeData | null> {
  if (isTestMode) return demoHome;
  const account = await getMyAccount();
  if (!account || account.role !== "student") return null;
  const db = supabase();
  const [passport, challengeData, projectBoard, studentProfile] = await Promise.all([
    getPassportData(),
    getChallengesData(),
    getProjectBoardData(),
    db.from("student_profiles").select("job_role_id").maybeSingle<{ job_role_id: string | null }>(),
  ]);
  if (studentProfile.error) throw new Error(`Couldn’t load your target role: ${studentProfile.error.message}`);
  if (!passport) return null;

  const roleId = studentProfile.data?.job_role_id;
  const roadmap = roleId
    ? await db.from("job_role_skills").select("position, weight, skills(id, name)").eq("job_role_id", roleId).order("position")
    : { data: [], error: null };
  if (roadmap.error) throw new Error(`Couldn’t load your roadmap: ${roadmap.error.message}`);
  const statuses = await db.from("student_skills").select("skill_id, status");
  if (statuses.error) throw new Error(`Couldn’t load your skill statuses: ${statuses.error.message}`);

  const statusById = new Map((statuses.data ?? []).map((row) => [row.skill_id, row.status]));
  const skills = ((roadmap.data ?? []) as unknown as { weight: number; skills: { id: string; name: string } | null }[])
    .flatMap((row) => row.skills ? [{ id: row.skills.id, name: row.skills.name, weight: row.weight, status: (statusById.get(row.skills.id) ?? "not_yet") as "not_yet" | "practised" | "verified" }] : []);
  const percent = readiness(skills, Object.fromEntries(skills.map((skill) => [skill.id, skill.weight])));
  const appliedIds = new Set(projectBoard.applications.map((application) => application.projectId));
  const projects = projectBoard.projects.filter((project) => !appliedIds.has(project.id));
  const initials = account.fullName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  const latestVerified = passport.skills.find((skill) => skill.status === "verified")?.skill;

  return {
    student: {
      firstName: account.firstName,
      initials,
      role: account.jobRole ?? "your target role",
      pathLabel: account.jobRole ? `${account.jobRole} path` : "Choose a target role",
    },
    readiness: {
      percent,
      readyAt: 70,
      skills: skills.map(({ name, status, weight }) => ({ name, status, weight })),
    },
    todaysChallenge: challengeData?.today ?? null,
    microProjects: projects.map(({ id, title, skillsLabel, lockedBy, fitPercent, placesLeft }) => ({ id, title, skillsLabel, lockedBy, fitPercent, placesLeft })),
    passport: {
      verified: passport.skills.filter((skill) => skill.status === "verified").length,
      practised: passport.skills.filter((skill) => skill.status === "practised").length,
      latestVerified,
    },
  };
}

/**
 * The project today's challenge works toward: the first micro-project locked by today's skill, and
 * how many more passes that skill needs to reach Practised. Null when nothing is waiting on it.
 */
export function nextUnlock(data: HomeData): { project: MicroProject; remaining: number } | null {
  const c = data.todaysChallenge;
  if (!c || c.done) return null;
  const project = data.microProjects.find((p) => p.lockedBy === c.skill);
  return project ? { project, remaining: c.of - c.passed } : null;
}

/**
 * What Gem says under the hello on Home: one line from where Readiness stands. The numbers come
 * from the fit engine (Module 2); this only picks the words.
 */
export function mascotLine(data: HomeData): string {
  const { percent, readyAt, skills } = data.readiness;
  const role = data.student.role;
  if (skills.length > 0 && skills.every((s) => s.status === "verified")) return "Every skill is Verified. You’re fully ready!";
  if (percent >= readyAt) return `You’re past ${readyAt}% — ready for ${role} roles!`;
  if (percent === 0) return "Let’s earn your first skill today.";
  return `${readyAt - percent}% more and you’re ready for ${role} roles.`;
}

/** "1 place left" / "3 places left". */
export function placesLeftLabel(n: number): string {
  return `${n} ${n === 1 ? "place" : "places"} left`;
}

/** Time-of-day greeting from the device clock. */
export function greetingFor(date: Date): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}
