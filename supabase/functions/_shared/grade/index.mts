// Module 3's grader: one entry point for every kind of challenge. Called by the grade-attempt Edge
// Function (and by db:check, which proves each live challenge with its own answer key).
import { gradeExplain, type Judge } from "./explain.mts";
import { gradeQuery } from "./query.mts";
import { gradeRun } from "./run.mts";
import { MAX_ANSWER, type AnswerKey, type ChallengeForGrading, type Graded, type PickAnswer } from "./types.mts";

export type { AnswerKey, ChallengeForGrading, Graded, PickAnswer } from "./types.mts";
export { AiUnavailable, geminiJudge, type Judge } from "./explain.mts";

// A pick answer: finding the line and choosing the fix are worth half each, so only both pass.
const LINE = 50;
const FIX = 50;

function gradePick(answer: string, challenge: ChallengeForGrading, key: AnswerKey): Graded {
  let pick: PickAnswer;
  try {
    pick = JSON.parse(answer) as PickAnswer;
  } catch {
    throw new Error("a pick answer is { line, option }");
  }
  if (!Number.isInteger(pick.line) || !Number.isInteger(pick.option) || pick.option < 0 || pick.option >= challenge.options.length) {
    throw new Error("a pick answer is { line, option }");
  }
  if (key.bug_line === null || key.fix_option === null) throw new Error("this challenge has no answer key yet");
  const lineOk = pick.line === key.bug_line;
  const fixOk = pick.option === key.fix_option;
  const score = (lineOk ? LINE : 0) + (fixOk ? FIX : 0);
  const graded: Graded = {
    score,
    checks: [
      lineOk
        ? { label: "Found the line with the bug", passed: true }
        : { label: "Found the line with the bug", passed: false, detail: `You picked line ${pick.line}.` },
      { label: "Picked the right fix", passed: fixOk },
    ],
  };
  return lineOk && fixOk ? graded : { ...graded, feedback: key.hint ? { kind: "hint", text: key.hint } : undefined };
}

/**
 * Grades one answer. Throws when the answer or the challenge can't be graded (the caller shows the
 * message); AiUnavailable when an Explain it answer couldn't reach the AI (nothing to record).
 * `judge` is the AI for Explain it (Gemini on the server, a fake in db:check).
 */
export async function gradeAnswer(challenge: ChallengeForGrading, key: AnswerKey, answer: string, judge?: Judge): Promise<Graded> {
  if (typeof answer !== "string" || answer.trim() === "") throw new Error("the answer is empty");
  if (answer.length > MAX_ANSWER) throw new Error(`the answer is longer than ${MAX_ANSWER} characters`);
  switch (challenge.mode) {
    case "run":
      return gradeRun(answer, key.tests, key.hint);
    case "query":
      return gradeQuery(answer, key.setup_sql, key.solution, key.ordered, key.hint);
    case "pick":
      return gradePick(answer, challenge, key);
    case "explain":
      return gradeExplain(answer, challenge, key.rubric, judge);
  }
}
