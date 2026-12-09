// The curriculum gap report (Module 1, PR B) — the one place the gap is worked out (AGENTS.md
// rule 2). Plain TypeScript with no imports, so the portal and scripts/db-check.mjs both load
// this file and prove it against hand-worked numbers.
//
// How it works (aligned with docs/research/m1-course-map-notes-2026-12-02.md):
//   - A skill counts as covered for a role when at least one mapped course teaches it (union across
//     all mapped courses). A skill taught by several courses is still counted once per role.
//   - Every score is an integer (rule 2):
//       coveredWeight = sum of weights of covered roadmap skills
//       gapWeight     = totalWeight - coveredWeight  (sum of weights of uncovered roadmap skills)
//       coveredPercent = round(coveredWeight * 100 / totalWeight)   (0 when totalWeight is 0)
//       gapPercent     = 100 - coveredPercent                       (0 when totalWeight is 0)
//     When a role's roadmap weights add up to 100, weight and percent are identical.

/** One skill on a role's roadmap, as loaded for the gap report. */
export type GapRoleSkillInput = {
  skillId: string;
  skill: string;
  position: number;
  weight: number;
};

/** One job role and its roadmap. */
export type GapRoleInput = {
  id: string;
  name: string;
  skills: GapRoleSkillInput[];
};

/** One faculty course and the skill ids it teaches. */
export type GapCourseInput = {
  code: string;
  name: string;
  skillIds: string[];
};

/** A short reference to a course that teaches a skill. */
export type CourseRef = { code: string; name: string };

/** One role × roadmap skill row in the curriculum gap report. */
export type GapSkillRow = {
  roleId: string;
  role: string;
  skillId: string;
  skill: string;
  position: number;
  weight: number;
  /** Mapped courses that teach this skill, sorted by course code; empty when unmapped. */
  courses: CourseRef[];
  covered: boolean;
  /** Integer weight left uncovered: 0 when covered, `weight` when unmapped. */
  gap: number;
};

/** One role's curriculum coverage and gap summary. */
export type RoleGap = {
  roleId: string;
  role: string;
  totalWeight: number;
  coveredWeight: number;
  gapWeight: number;
  /** 0–100 integer. */
  coveredPercent: number;
  /** 0–100 integer: 0 when every roadmap skill is covered, 100 when none are. */
  gapPercent: number;
  skillsCount: number;
  coveredCount: number;
  missingCount: number;
  /** Biggest gap first (uncovered by weight desc, then covered by weight desc). */
  skills: GapSkillRow[];
};

export type CurriculumGapReport = {
  courseCount: number;
  /** Distinct skills taught by at least one mapped course. */
  mappedSkillCount: number;
  /** Biggest gap first. */
  roles: RoleGap[];
  /** Every role × roadmap skill, biggest gap first. */
  rows: GapSkillRow[];
  /** Only the unmapped role × roadmap skills, biggest gap first. */
  missing: GapSkillRow[];
};

const byGap = (a: GapSkillRow, b: GapSkillRow) =>
  b.gap - a.gap || b.weight - a.weight || a.role.localeCompare(b.role) || a.position - b.position || a.skill.localeCompare(b.skill);

export function curriculumGapReport(roles: GapRoleInput[], courses: GapCourseInput[]): CurriculumGapReport {
  // Build skillId → distinct courses (sorted by code), so a skill taught by two courses is never double-counted.
  const sortedCourses = [...courses].sort((a, b) => a.code.localeCompare(b.code));
  const taughtBy = new Map<string, CourseRef[]>();
  for (const c of sortedCourses) {
    const ref: CourseRef = { code: c.code, name: c.name };
    for (const skillId of new Set(c.skillIds)) {
      const list = taughtBy.get(skillId);
      if (!list) taughtBy.set(skillId, [ref]);
      else if (!list.some((x) => x.code === ref.code)) list.push(ref);
    }
  }

  const allRows: GapSkillRow[] = [];
  const roleSummaries: RoleGap[] = roles.map((r) => {
    const own: GapSkillRow[] = r.skills.map((s) => {
      const weight = Math.max(0, Math.round(s.weight));
      const matched = taughtBy.get(s.skillId) ?? [];
      const covered = matched.length > 0;
      const row: GapSkillRow = {
        roleId: r.id,
        role: r.name,
        skillId: s.skillId,
        skill: s.skill,
        position: s.position,
        weight,
        courses: matched,
        covered,
        gap: covered ? 0 : weight,
      };
      allRows.push(row);
      return row;
    });

    const totalWeight = own.reduce((sum, s) => sum + s.weight, 0);
    const coveredWeight = own.reduce((sum, s) => sum + (s.covered ? s.weight : 0), 0);
    const gapWeight = totalWeight - coveredWeight;
    const coveredPercent = totalWeight > 0 ? Math.round((coveredWeight * 100) / totalWeight) : 0;
    const gapPercent = totalWeight > 0 ? 100 - coveredPercent : 0;
    const coveredCount = own.filter((s) => s.covered).length;

    return {
      roleId: r.id,
      role: r.name,
      totalWeight,
      coveredWeight,
      gapWeight,
      coveredPercent,
      gapPercent,
      skillsCount: own.length,
      coveredCount,
      missingCount: own.length - coveredCount,
      skills: [...own].sort(byGap),
    };
  });

  roleSummaries.sort((a, b) => b.gapPercent - a.gapPercent || b.gapWeight - a.gapWeight || a.role.localeCompare(b.role));
  const rows = [...allRows].sort(byGap);

  return {
    courseCount: sortedCourses.length,
    mappedSkillCount: taughtBy.size,
    roles: roleSummaries,
    rows,
    missing: rows.filter((r) => !r.covered),
  };
}
