import { getMyAccount } from "./auth";
import { getChallengesData, type TodaysChallenge } from "./challenges";
import { demoHome } from "./demo/home";
import { pointsToReady } from "./fitEngine";
import { getPassportData } from "./passport";
import { getProjectBoardData, loadProjectMatches } from "./projects";
import { getStudentReadiness } from "./readiness";
import { isTestMode } from "./testMode";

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
  /** Already ranked by the fit engine (Module 2), best first. Home features the first open one. */
  microProjects: MicroProject[];
  /** Counts of the student's skills by status, and the skill most recently Verified (Module 5). */
  passport: { verified: number; practised: number; latestVerified?: string } | null;
};

export async function getHomeData(): Promise<HomeData | null> {
  const current = await getStudentReadiness();
  if (!current) return null;

  if (isTestMode) {
    return {
      ...demoHome,
      student: { ...demoHome.student, role: current.role, pathLabel: `${current.role} path` },
      readiness: current,
      microProjects: await loadProjectMatches(),
    };
  }

  const account = await getMyAccount();
  if (!account || account.role !== "student") return null;
  const [passport, challenges, board] = await Promise.all([
    getPassportData(), getChallengesData(), getProjectBoardData(),
  ]);
  const appliedIds = new Set(board.applications.map(({ projectId }) => projectId));
  return {
    student: {
      firstName: account.firstName,
      initials: account.fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
      role: current.role,
      pathLabel: `${current.role} path`,
    },
    readiness: current,
    todaysChallenge: challenges?.today ?? null,
    microProjects: board.projects.filter(({ id }) => !appliedIds.has(id)),
    passport: passport ? {
      verified: passport.skills.filter(({ status }) => status === "verified").length,
      practised: passport.skills.filter(({ status }) => status === "practised").length,
      latestVerified: passport.skills.find(({ status }) => status === "verified")?.skill,
    } : null,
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
  if (skills.length === 0) return "A skills roadmap hasn’t been added for this role yet.";
  if (skills.length > 0 && skills.every((s) => s.status === "verified")) return "Every skill is Verified. You’re fully ready!";
  if (percent >= readyAt) return `You’re past ${readyAt}% — ready for ${role} roles!`;
  if (percent === 0) return "Let’s earn your first skill today.";
  return `${pointsToReady(percent)} percentage points to reach Ready for ${role} roles.`;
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
