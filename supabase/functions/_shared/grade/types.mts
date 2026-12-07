// Module 3's grader: shared types. Plain TypeScript (erasable syntax only), so the same files run
// in the grade-attempt Edge Function (Deno) and in `pnpm db:check` (Node), which proves every live
// challenge with its own answer key.

/** One line on the Result screen: a test (run), a check on the query (query) or a step (pick). */
export type Check = { label: string; passed: boolean; detail?: string };

/** What a grader returns. The score is 0–100; whether it passes is decided by the database (challenge_rules). */
export type Graded = {
  score: number;
  checks: Check[];
  feedback?: { kind: "hint" | "ai"; text: string };
};

/** The columns of public.challenges the grader needs. */
export type ChallengeForGrading = {
  id: string;
  mode: "run" | "pick" | "query" | "explain";
  language: string;
  /** What the student is asked (Explain it: the question the AI grades against). */
  task: string;
  code: string;
  options: string[];
};

/** A hidden test for a `run` challenge: evaluate `expr` after the student's code, compare with `expect`. */
export type RunTest = { label: string; expr: string; expect: unknown };

/** The columns of public.challenge_keys (never sent to the app). */
export type AnswerKey = {
  tests: RunTest[];
  setup_sql: string;
  solution: string;
  ordered: boolean;
  bug_line: number | null;
  fix_option: number | null;
  hint: string;
  /** explain: the points the answer should make, weights adding up to 100. */
  rubric: { point: string; weight: number }[];
};

/** A `pick` answer: the line the student tapped (1-based) and the fix they chose (0-based). */
export type PickAnswer = { line: number; option: number };

export const MAX_ANSWER = 20000;
