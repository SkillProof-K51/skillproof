export type SkillStatus = "verified" | "practised" | "not_yet";
export const READY_AT = 70;

export type SkillProgress = {
  id: string;
  status: SkillStatus;
};

const SKILL_CREDIT_PERCENT: Record<SkillStatus, number> = {
  verified: 100,
  practised: 50,
  not_yet: 0,
};

export function skillCreditPercent(status: SkillStatus): number {
  return SKILL_CREDIT_PERCENT[status];
}

/**
 * Calculates weighted Readiness (0–100).
 * Weights come from job_role_skills.weight.
 */
export function readiness(
  skills: SkillProgress[],
  weights: Record<string, number>,
): number {
  let earnedWeight = 0;
  let totalWeight = 0;

  for (const skill of skills) {
    const weight = weights[skill.id];

    if (typeof weight !== "number" || !Number.isFinite(weight) || weight <= 0) {
      continue;
    }

    totalWeight += weight;

    earnedWeight += weight * (skillCreditPercent(skill.status) / 100);
  }

  if (totalWeight === 0) return 0;

  return Math.floor((earnedWeight * 100) / totalWeight);
}

/** A student is Ready at 70% or above. */
export function isReady(percent: number): boolean {
  return percent >= READY_AT;
}

export function pointsToReady(percent: number): number {
  return Math.max(0, READY_AT - percent);
}

/**
 * Project requirements count equally. Missing statuses earn zero.
 * Verified + Practised + Not yet = 50%; Practised alone = 50%; no requirements = 0%.
 */
export function fit(projectSkills: readonly string[], studentStatuses: ReadonlyMap<string, SkillStatus>): number {
  const ids = [...new Set(projectSkills)];
  return readiness(
    ids.map((id) => ({ id, status: studentStatuses.get(id) ?? "not_yet" })),
    Object.fromEntries(ids.map((id) => [id, 1])),
  );
}

/*
 * Five worked examples:
 *
 * 1. All verified:
 *    readiness([{id:"html_css",status:"verified"}], {html_css:100})
 *    = 100
 *
 * 2. All practised:
 *    readiness([{id:"html_css",status:"practised"}], {html_css:100})
 *    = 50
 *
 * 3. Not yet:
 *    readiness([{id:"html_css",status:"not_yet"}], {html_css:100})
 *    = 0
 *
 * 4. Mixed:
 *    60 weight verified + 40 weight practised
 *    = (60 + 20) / 100 × 100 = 80
 *
 * 5. Aina Sofea — Web Developer:
 *    HTML/CSS verified (20), JavaScript verified (25),
 *    Git verified (10), React practised (20),
 *    TypeScript practised (15), Node.js not yet (10).
 *    = (20 + 25 + 10 + 10 + 7.5 + 0) / 100 × 100
 *    = 72 after flooring. Ready.
 */
