// Roles & weights (Module 1): a role's weights must add up to 100, so each one reads as that skill's
// share of the role's Readiness %. The rule, and the helper that makes a roadmap add up, live here
// and nowhere else (AGENTS.md rule 2): the editor shows the result, the server action checks again
// before it saves, and scripts/db-check.mjs tries both. Plain TypeScript with no imports, so the
// browser, the server and that script can all load this one file.

/** What a role's weights must add up to. */
export const WEIGHT_TOTAL = 100;

export type WeightCheck = {
  /** Every weight is a whole number from 1 to 100, and together they make exactly 100. */
  ok: boolean;
  /** What the valid numbers add up to: the editor's "Total". */
  total: number;
  /** What to do next, in words; says "add up to 100" when all is well. */
  message: string;
};

/** Can this roadmap be saved? Called by the editor on every keystroke and again by the server action. */
export function checkWeights(weights: number[]): WeightCheck {
  const total = weights.reduce((sum, w) => sum + (Number.isFinite(w) ? w : 0), 0);
  if (weights.length === 0) return { ok: false, total, message: "Add at least one skill to the roadmap." };
  if (!weights.every((w) => Number.isInteger(w) && w >= 1 && w <= WEIGHT_TOTAL)) {
    return { ok: false, total, message: `Give every skill a whole-number weight from 1 to ${WEIGHT_TOTAL}.` };
  }
  if (total < WEIGHT_TOTAL) return { ok: false, total, message: `The weights add up to ${total}: ${WEIGHT_TOTAL - total} short of ${WEIGHT_TOTAL}.` };
  if (total > WEIGHT_TOTAL) return { ok: false, total, message: `The weights add up to ${total}: ${total - WEIGHT_TOTAL} over ${WEIGHT_TOTAL}.` };
  return { ok: true, total, message: `The weights add up to ${WEIGHT_TOTAL}.` };
}

/**
 * The same proportions, scaled to add up to exactly 100: the leftover points go to the biggest
 * fractions (as in the job-ad migration), and no skill drops below 1. Equal shares when there is
 * nothing to scale. The editor's "Make them add up to 100" button.
 */
export function scaleTo100(weights: number[]): number[] {
  const n = weights.length;
  if (n === 0 || n > WEIGHT_TOTAL) return [...weights];
  const positive = weights.map((w) => (Number.isFinite(w) && w > 0 ? w : 0));
  const sum = positive.reduce((a, b) => a + b, 0);
  const exact = sum > 0 ? positive.map((w) => (w * WEIGHT_TOTAL) / sum) : positive.map(() => WEIGHT_TOTAL / n);
  const scaled = exact.map(Math.floor);
  const byFraction = exact.map((x, i) => ({ i, rest: x - Math.floor(x) })).sort((a, b) => b.rest - a.rest || a.i - b.i);
  const missing = WEIGHT_TOTAL - scaled.reduce((a, b) => a + b, 0);
  for (let k = 0; k < missing; k++) scaled[byFraction[k % n].i] += 1;
  // a skill never counts for 0: lend it one point from the biggest (of those level at the top, the
  // one with the smallest weight, so a heavier skill never ends up with less than a lighter one)
  for (let i = 0; i < n; i++) {
    if (scaled[i] >= 1) continue;
    scaled[i] = 1;
    const top = Math.max(...scaled);
    const donors = scaled.flatMap((points, k) => (points === top ? [k] : []));
    scaled[donors.sort((a, b) => positive[a] - positive[b] || a - b)[0]] -= 1;
  }
  return scaled;
}
