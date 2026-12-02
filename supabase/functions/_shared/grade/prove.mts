// Proving a challenge before it goes live (Azim, 2 Dec): its own answer must score 100 and its
// starting code must fail; a pick must point inside the code at one of its fixes; an Explain it
// needs a rubric of 3–4 points adding up to 100 (the AI isn't called to prove it). The one place
// this is decided: the challenge-admin Edge Function runs it on Go live, and `pnpm db:check` runs
// it on every live challenge.
import { gradeAnswer } from "./index.mts";
import type { AnswerKey, ChallengeForGrading, Check } from "./types.mts";

export type Proof = { ok: boolean; checks: Check[] };

const PASS_MARK = 70; // the same as challenge_rules(); a starting code at or above it would pass untouched

async function scoreOf(challenge: ChallengeForGrading, key: AnswerKey, answer: string): Promise<{ score: number; error?: string }> {
  try {
    return { score: (await gradeAnswer(challenge, key, answer)).score };
  } catch (e) {
    return { score: 0, error: e instanceof Error ? e.message : String(e) };
  }
}

function proveRubric(key: AnswerKey): Check[] {
  const rubric = Array.isArray(key.rubric) ? key.rubric : [];
  const sum = rubric.reduce((t, r) => t + (Number.isInteger(r.weight) ? r.weight : 0), 0);
  const wellFormed = rubric.every((r) => typeof r.point === "string" && r.point.trim().length >= 10 && Number.isInteger(r.weight) && r.weight > 0);
  return [
    { label: "Has 3 or 4 rubric points", passed: rubric.length >= 3 && rubric.length <= 4, detail: `It has ${rubric.length}.` },
    { label: "Each point says what to look for and has a weight", passed: rubric.length > 0 && wellFormed },
    { label: "The weights add up to 100", passed: sum === 100, detail: `They add up to ${sum}.` },
  ];
}

export async function proveChallenge(challenge: ChallengeForGrading, key: AnswerKey): Promise<Proof> {
  let checks: Check[];
  if (challenge.mode === "explain") {
    checks = proveRubric(key);
  } else if (challenge.mode === "pick") {
    const lines = challenge.code.split("\n").length;
    const options = challenge.options.length;
    const inCode = key.bug_line !== null && key.bug_line >= 1 && key.bug_line <= lines;
    const fixOk = key.fix_option !== null && key.fix_option >= 0 && key.fix_option < options;
    checks = [
      { label: "Has 2 to 4 fixes to pick from", passed: options >= 2 && options <= 4, detail: `It has ${options}.` },
      { label: "The buggy line is in the code", passed: inCode, detail: `Line ${key.bug_line ?? "—"} of ${lines}.` },
      { label: "The right fix is one of the fixes", passed: fixOk },
    ];
    if (inCode && fixOk) {
      const right = await scoreOf(challenge, key, JSON.stringify({ line: key.bug_line, option: key.fix_option }));
      checks.push({ label: "Its answer scores 100", passed: right.score === 100, detail: right.error ?? `It scores ${right.score}.` });
    }
  } else {
    const right = await scoreOf(challenge, key, key.solution);
    const start = await scoreOf(challenge, key, challenge.code);
    checks = [
      { label: "Its answer scores 100", passed: right.score === 100, detail: right.error ?? `It scores ${right.score}.` },
      { label: "Its starting code fails", passed: start.score < PASS_MARK, detail: `It scores ${start.score}${start.error ? ` (${start.error})` : ""}.` },
    ];
  }
  // a passed check needs no explanation
  checks = checks.map((c) => (c.passed ? { label: c.label, passed: true } : c));
  return { ok: checks.every((c) => c.passed), checks };
}
