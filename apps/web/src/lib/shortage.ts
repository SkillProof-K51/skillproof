// The skill shortage score (Module 5, Azim's picks 2 Dec) — the one place it is worked out (rule 2).
// Plain TypeScript with no imports, so `pnpm db:check` can prove it with numbers worked out by hand.
//
// For each skill on a role's roadmap:
//   verified share = Verified students aiming at the role ÷ students aiming at the role (0–100)
//   shortage       = the skill's job-ad weight × the share NOT Verified           (0–weight)
// A role's gap is the sum of its skills' shortages (0–100, since a role's weights add up to 100):
// 100 = nobody is Verified in anything it needs; 0 = everyone is Verified in everything.
// No students aiming at a role = no supply at all, so every skill's shortage is its full weight.

/** One role × skill, as the database's skill_supply() counts it. */
export type SupplyRow = {
  job_role_id: string;
  role: string;
  skill_id: string;
  skill: string;
  position: number;
  /** Module 1's job-ad weight (1–100; a role's add up to 100). */
  weight: number;
  /** Students aiming at the role. */
  students: number;
  verified: number;
  /** Practised, not yet Verified: on the way, not counted as supply. */
  practised: number;
};

export type SkillShortage = {
  roleId: string;
  role: string;
  skill: string;
  weight: number;
  students: number;
  verified: number;
  practised: number;
  /** 0–100 */
  verifiedShare: number;
  /** 0–weight: how much of the role's demand this skill leaves unmet. */
  shortage: number;
};

export type RoleShortage = {
  roleId: string;
  role: string;
  students: number;
  /** 0–100: the role's demand not met by Verified students (the sum of its skills' shortages). */
  gap: number;
  /** Biggest shortage first. */
  skills: SkillShortage[];
};

export type ShortageReport = {
  /** Biggest gap first. */
  roles: RoleShortage[];
  /** Every role × skill, biggest shortage first: the report's main table. */
  biggest: SkillShortage[];
};

const bySize = (a: SkillShortage, b: SkillShortage) => b.shortage - a.shortage || b.weight - a.weight || a.skill.localeCompare(b.skill);

export function shortageReport(rows: SupplyRow[]): ShortageReport {
  const skills: SkillShortage[] = rows.map((r) => {
    const students = Math.max(0, r.students);
    const verified = Math.min(Math.max(0, r.verified), students);
    return {
      roleId: r.job_role_id,
      role: r.role,
      skill: r.skill,
      weight: r.weight,
      students,
      verified,
      practised: Math.max(0, r.practised),
      verifiedShare: students ? Math.round((100 * verified) / students) : 0,
      shortage: students ? Math.round((r.weight * (students - verified)) / students) : r.weight,
    };
  });
  const roleIds = [...new Set(skills.map((s) => s.roleId))];
  const roles = roleIds
    .map((id) => {
      const own = skills.filter((s) => s.roleId === id);
      return { roleId: id, role: own[0].role, students: own[0].students, gap: own.reduce((t, s) => t + s.shortage, 0), skills: [...own].sort(bySize) };
    })
    .sort((a, b) => b.gap - a.gap || a.role.localeCompare(b.role));
  return { roles, biggest: [...skills].sort(bySize) };
}
