import { FunctionsHttpError } from "@supabase/supabase-js";

import { demoChallenges, demoDetails, demoResults } from "./demo/challenges";
import type { SkillStatus } from "./fitEngine";
import { supabase } from "./supabase";
import { isTestMode } from "./testMode";

/**
 * The three kinds of challenge (spec, Module 3). Fix the bug and SQL live are checked automatically;
 * Explain it is graded by AI against our rubric.
 */
export type ChallengeKind = "fix_bug" | "sql_live" | "explain_it";

/**
 * How the answer is given and checked (public.challenges.mode): run = edit JavaScript, hidden tests
 * run it · pick = tap the buggy line, pick the fix · query = write SQL, run on a throwaway copy ·
 * explain = write an explanation, graded by AI against the challenge's rubric.
 */
export type AnswerMode = "run" | "pick" | "query" | "explain";

/** One challenge per day, picked by Module 3. */
export type TodaysChallenge = {
  id: string;
  title: string;
  /** First few lines of today's code or query — a teaser, never the answer. */
  preview?: string[];
  skill: string;
  /** Passed challenges in this skill so far, out of `of` (the passes that make it Practised). */
  passed: number;
  of: number;
  minutes: number;
  /** True once today's challenge is passed — the card switches to "Done for today". */
  done?: boolean;
};

export type Challenge = {
  id: string;
  title: string;
  skill: string;
  kind: ChallengeKind;
  minutes: number;
  /** The student's best attempt so far; absent = not tried yet. Score and pass come from the challenge scorer (rule 2). */
  best?: { score: number; passed: boolean };
};

/** A skill on its way to Practised: challenges passed so far, out of `of`. */
export type SkillProgress = { skill: string; passed: number; of: number };

/** A row of the Challenges tab's skill list: its progress and where it stands now. */
export type SkillRow = SkillProgress & { status: SkillStatus };

/** What the Challenges tab displays. Every score and count is computed by Module 3 — the screen only shows it. */
export type ChallengesData = {
  /** Passes (at the pass mark) that make a skill Practised — the scorer's rule, shown in the hero. */
  passesToPractise: number;
  /** null = no challenge picked for today; the card is hidden. */
  today: TodaysChallenge | null;
  /**
   * Every skill with live challenges: the ones still to go first (closest to Practised first), then
   * the ones already Practised or Verified, so a student sees what they finished stay on the list.
   */
  skills: SkillRow[];
  /** Everything else to practise, in Module 3's order: still to pass first, passed last. */
  challenges: Challenge[];
};

/** One graded attempt, as the Result screen shows it. Every number comes from the challenge scorer (rule 2). */
export type ChallengeResult = {
  challengeId: string;
  title: string;
  skill: string;
  kind: ChallengeKind;
  /** 0–100 integer. */
  score: number;
  /** The score a pass needs (0–100) — the scorer's rule, shown beside the score. */
  passMark: number;
  passed: boolean;
  /** The skill's progress after this attempt. */
  progress: SkillProgress;
  /** True when this attempt made the skill Practised (only Module 3 writes that status). */
  nowPractised: boolean;
  /** Tests (Fix the bug), checks on the query's result (SQL live) or rubric lines (Explain it). */
  checks: { label: string; passed: boolean; detail?: string }[];
  /** ai = the AI's feedback on an Explain it answer · hint = a nudge after a missed check. */
  feedback?: { kind: "ai" | "hint"; text: string };
  /** A micro-project this attempt opened: every skill it needs is Practised now. */
  unlocked?: { id: string; title: string };
};

/** A challenge's own page, before the student starts it (Module 3). */
export type ChallengeDetail = Challenge & {
  /** What to do, in a sentence or two. */
  task: string;
  /** The code (Fix the bug, Explain it) or the tables (SQL live) — a teaser, never the answer. */
  preview: string[];
  /** The skill's passes so far, out of the passes that make it Practised. */
  progress: SkillProgress;
  /** How to answer it (real data only: TEST MODE jumps straight to a demo result). */
  answer?: { mode: AnswerMode; language: string; code: string; options: string[] };
};

/** The fewest words an Explain it answer needs; the grader on the server refuses fewer (same number). */
export const EXPLAIN_MIN_WORDS = 8;

/** How many words an explanation has so far. */
export const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/** "1 more to Practised" / "3 more to Practised". */
export function toPractisedLabel(s: SkillProgress): string {
  return `${s.of - s.passed} more to Practised`;
}

/** The line under a skill in the Challenges tab's list. */
export function skillRowLabel(s: SkillRow): string {
  // the row's badge already says Practised / Verified; this line says how it got there
  if (s.status === "verified") return "Rated by a mentor";
  if (s.status === "practised") return `${s.of} challenges passed`;
  return toPractisedLabel(s);
}

// ─── real data ────────────────────────────────────────────────────────────────────────────────

type Row = {
  id: string;
  title: string;
  task: string;
  kind: ChallengeKind;
  mode: AnswerMode;
  language: string;
  code: string;
  options: string[];
  minutes: number;
  skill_id: string;
  skills: { name: string } | null;
};

type Board = {
  passMark: number;
  of: number;
  rows: Row[];
  best: Map<string, { score: number; passed: boolean }>;
  passes: Map<string, number>;
  done: Map<string, Exclude<SkillStatus, "not_yet">>; // skills already Practised or Verified
};

const failed = (what: string, e: { message: string } | null) => {
  if (e) throw new Error(`Couldn’t load ${what}: ${e.message}`);
};

async function studentId(): Promise<string> {
  const { data, error } = await supabase().auth.getUser();
  if (error || !data.user) throw new Error("Log in to see your challenges.");
  return data.user.id;
}

/** Everything the challenge screens show, in one round trip of parallel reads. */
async function loadBoard(): Promise<Board> {
  const db = supabase();
  const me = await studentId();
  const [rules, challenges, attempts, passes, statuses] = await Promise.all([
    db.rpc("challenge_rules").single<{ pass_mark: number; passes_to_practise: number }>(),
    db.from("challenges").select("id, title, task, kind, mode, language, code, options, minutes, skill_id, skills(name)").eq("status", "live").order("id"),
    db.from("attempts").select("challenge_id, score, passed").eq("student_id", me),
    db.rpc("skill_passes", { p_student: me }),
    db.from("student_skills").select("skill_id, status").eq("student_id", me),
  ]);
  failed("the rules", rules.error);
  failed("challenges", challenges.error);
  failed("your attempts", attempts.error);
  failed("your passes", passes.error);
  failed("your skills", statuses.error);

  const best = new Map<string, { score: number; passed: boolean }>();
  for (const a of (attempts.data ?? []) as { challenge_id: string; score: number; passed: boolean }[]) {
    const was = best.get(a.challenge_id);
    if (!was || a.score > was.score) best.set(a.challenge_id, { score: a.score, passed: a.passed || !!was?.passed });
    else if (a.passed) was.passed = true;
  }
  return {
    passMark: rules.data!.pass_mark,
    of: rules.data!.passes_to_practise,
    rows: (challenges.data ?? []) as unknown as Row[],
    best,
    passes: new Map(((passes.data ?? []) as { skill_id: string; passed: number }[]).map((p) => [p.skill_id, p.passed])),
    done: new Map(
      ((statuses.data ?? []) as { skill_id: string; status: SkillStatus }[])
        .filter((s): s is { skill_id: string; status: Exclude<SkillStatus, "not_yet"> } => s.status !== "not_yet")
        .map((s) => [s.skill_id, s.status]),
    ),
  };
}

const skillName = (r: Row) => r.skills?.name ?? r.skill_id;
const progressOf = (b: Board, r: Row): SkillProgress => ({ skill: skillName(r), passed: Math.min(b.passes.get(r.skill_id) ?? 0, b.of), of: b.of });
const asChallenge = (b: Board, r: Row): Challenge => ({ id: r.id, title: r.title, skill: skillName(r), kind: r.kind, minutes: r.minutes, best: b.best.get(r.id) });

/**
 * Skills still on their way to Practised, closest first, then the finished ones; the next
 * challenge comes from the first skill still to go.
 */
function boardToData(b: Board): ChallengesData {
  const open = b.rows.filter((r) => !b.done.has(r.skill_id));
  const skillsOf = (rows: Row[]) => [...new Set(rows.map((r) => r.skill_id))].map((id) => rows.find((r) => r.skill_id === id)!);
  const skills = skillsOf(open)
    .map((r) => progressOf(b, r))
    .sort((x, y) => y.passed - x.passed || x.skill.localeCompare(y.skill));
  const finished: SkillRow[] = skillsOf(b.rows.filter((r) => b.done.has(r.skill_id)))
    .map((r) => ({ ...progressOf(b, r), status: b.done.get(r.skill_id)! }))
    .sort((x, y) => x.skill.localeCompare(y.skill));
  const rank = (r: Row) => skills.findIndex((s) => s.skill === skillName(r));
  const notPassed = open.filter((r) => !b.best.get(r.id)?.passed).sort((x, y) => rank(x) - rank(y));
  const next = notPassed[0];
  const today: TodaysChallenge | null = next
    ? { id: next.id, title: next.title, preview: next.code.split("\n").slice(0, 4), ...progressOf(b, next), minutes: next.minutes }
    : null;
  const rest = b.rows.filter((r) => r.id !== next?.id);
  const ordered = [...rest.filter((r) => !b.best.get(r.id)?.passed), ...rest.filter((r) => b.best.get(r.id)?.passed)];
  return {
    passesToPractise: b.of,
    today,
    skills: [...skills.map((s): SkillRow => ({ ...s, status: "not_yet" })), ...finished],
    challenges: ordered.map((r) => asChallenge(b, r)),
  };
}

// The attempt just graded, so the Result screen shows it (with "now Practised") without a reload.
const fresh = new Map<string, ChallengeResult>();

// ─── what the screens call ────────────────────────────────────────────────────────────────────

/** The Challenges tab's data, or null when there is nothing to show yet. */
export async function getChallengesData(): Promise<ChallengesData | null> {
  if (isTestMode) return demoChallenges;
  const board = await loadBoard();
  return board.rows.length ? boardToData(board) : null;
}

/** One challenge's page, or null when there is no such live challenge. */
export async function getChallengeDetail(challengeId: string): Promise<ChallengeDetail | null> {
  if (isTestMode) return demoDetails[challengeId] ?? null;
  const board = await loadBoard();
  const r = board.rows.find((x) => x.id === challengeId);
  if (!r) return null;
  return {
    ...asChallenge(board, r),
    task: r.task,
    preview: r.code.split("\n"),
    progress: progressOf(board, r),
    answer: { mode: r.mode, language: r.language, code: r.code, options: r.options },
  };
}

/**
 * The result to show for a challenge: the attempt just graded (`justNow`), else the student's
 * latest one. null when there is none.
 */
export async function getChallengeResult(challengeId: string, justNow = false): Promise<ChallengeResult | null> {
  if (isTestMode) return demoResults[challengeId] ?? null;
  if (justNow && fresh.has(challengeId)) return fresh.get(challengeId)!;
  const db = supabase();
  const me = await studentId();
  const [board, latest] = await Promise.all([
    loadBoard(),
    db.from("attempts").select("score, passed, checks, feedback").eq("student_id", me).eq("challenge_id", challengeId).order("created_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  failed("your result", latest.error);
  const r = board.rows.find((x) => x.id === challengeId);
  if (!r || !latest.data) return null;
  const a = latest.data as Pick<ChallengeResult, "score" | "passed" | "checks"> & { feedback: ChallengeResult["feedback"] | null };
  return {
    challengeId,
    title: r.title,
    skill: skillName(r),
    kind: r.kind,
    score: a.score,
    passMark: board.passMark,
    passed: a.passed,
    progress: progressOf(board, r),
    nowPractised: false,
    checks: a.checks,
    feedback: a.feedback ?? undefined,
  };
}

/** A `pick` answer as the grader reads it: the tapped line (1-based) and the chosen fix. */
export const pickAnswer = (line: number, option: number) => JSON.stringify({ line, option });

/**
 * Sends an answer to the grader (the grade-attempt Edge Function) and returns the graded result.
 * The score, pass and Practised are decided on the server; the app only shows them (rules 2, 7).
 */
export async function submitAttempt(challenge: ChallengeDetail, answer: string): Promise<ChallengeResult> {
  if (isTestMode) throw new Error("TEST MODE: answers aren’t graded. Turn TEST MODE off to try a real challenge.");
  const { data, error } = await supabase().functions.invoke("grade-attempt", { body: { challengeId: challenge.id, answer } });
  if (error) {
    let message = error.message;
    if (error instanceof FunctionsHttpError) {
      const body = (await error.context.json().catch(() => null)) as { error?: string } | null;
      if (body?.error) message = body.error;
    }
    throw new Error(message);
  }
  const g = data as {
    score: number;
    passed: boolean;
    pass_mark: number;
    passes: number;
    of: number;
    now_practised: boolean;
    checks: ChallengeResult["checks"];
    feedback: ChallengeResult["feedback"] | null;
  };
  const result: ChallengeResult = {
    challengeId: challenge.id,
    title: challenge.title,
    skill: challenge.skill,
    kind: challenge.kind,
    score: g.score,
    passMark: g.pass_mark,
    passed: g.passed,
    progress: { skill: challenge.skill, passed: g.passes, of: g.of },
    nowPractised: g.now_practised,
    checks: g.checks,
    feedback: g.feedback ?? undefined,
  };
  fresh.set(challenge.id, result);
  return result;
}
