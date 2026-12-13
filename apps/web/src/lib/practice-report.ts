import "server-only";

import { demoPracticeRows } from "./demo/challenges";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

/** One student in one skill (the database's practice_report(): every number is worked out there). */
export type PracticeRow = {
  student_id: string;
  student: string;
  skill_id: string;
  skill: string;
  attempts: number;
  passed: number;
  /** 0–100 */
  pass_rate: number;
  /** 0–100 */
  average_score: number;
  status: "not_yet" | "practised" | "verified";
  /** Days from the first attempt in the skill to Practised; null until Practised. */
  days_to_practised: number | null;
};

/** One skill across every student: the report's first table. */
export type SkillSummary = {
  skill: string;
  students: number;
  attempts: number;
  /** 0–100, over every attempt in the skill */
  passRate: number;
  /** 0–100, over every attempt in the skill */
  averageScore: number;
  /** Students who reached Practised (or Verified) in it. */
  practised: number;
  /** The middle of their days to Practised; null when nobody has got there yet. */
  medianDays: number | null;
};

/** The whole report in four numbers, for the tiles above its tables. */
export type PracticeTotals = {
  students: number;
  attempts: number;
  /** 0–100, over every attempt */
  passRate: number;
  /** Student × skill pairs that reached Practised (or Verified), out of `pairs`. */
  practised: number;
  pairs: number;
};

/** Every student × skill row. RLS: an admin or a coordinator sees everyone. */
export async function getPracticeReport(): Promise<PracticeRow[]> {
  if (isTestMode) return demoPracticeRows;
  const { data, error } = await (await createClient()).rpc("practice_report");
  if (error) throw new Error(`Couldn’t load the practice report: ${error.message}`);
  return (data ?? []) as PracticeRow[];
}

/**
 * The per-skill view of the report, from its rows — the one place it is summed up (rule 2). Pass
 * rate and average are weighted by attempts (an attempt counts the same whoever made it), so they
 * match the per-student numbers. Integers, biggest skill first.
 */
export function summariseBySkill(rows: PracticeRow[]): SkillSummary[] {
  const bySkill = new Map<string, PracticeRow[]>();
  for (const r of rows) bySkill.set(r.skill, [...(bySkill.get(r.skill) ?? []), r]);
  return [...bySkill.entries()]
    .map(([skill, rs]) => {
      const attempts = rs.reduce((t, r) => t + r.attempts, 0);
      const passed = rs.reduce((t, r) => t + r.passed, 0);
      const scoreSum = rs.reduce((t, r) => t + r.average_score * r.attempts, 0);
      const days = rs.flatMap((r) => (r.days_to_practised === null ? [] : [r.days_to_practised])).sort((a, b) => a - b);
      const mid = Math.floor(days.length / 2);
      return {
        skill,
        students: rs.length,
        attempts,
        passRate: attempts ? Math.round((100 * passed) / attempts) : 0,
        averageScore: attempts ? Math.round(scoreSum / attempts) : 0,
        practised: rs.filter((r) => r.status !== "not_yet").length,
        medianDays: days.length ? (days.length % 2 ? days[mid] : Math.round((days[mid - 1] + days[mid]) / 2)) : null,
      };
    })
    .sort((a, b) => b.students - a.students || a.skill.localeCompare(b.skill));
}

/** The report's totals, from its rows — the one place they are summed up (rule 2). */
export function practiceTotals(rows: PracticeRow[]): PracticeTotals {
  const attempts = rows.reduce((t, r) => t + r.attempts, 0);
  const passed = rows.reduce((t, r) => t + r.passed, 0);
  return {
    students: new Set(rows.map((r) => r.student_id)).size,
    attempts,
    passRate: attempts ? Math.round((100 * passed) / attempts) : 0,
    practised: rows.filter((r) => r.status !== "not_yet").length,
    pairs: rows.length,
  };
}
