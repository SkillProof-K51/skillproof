import "server-only";

import type { ChallengeRow, KeyRow, Kind, Mode } from "./challenge-form";
import { demoChallengeKeys, demoChallengeList, demoSkills } from "./demo/challenges";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type ChallengeStatus = "draft" | "live" | "retired";

/** One row of the admin's challenge list (Module 3). */
export type ChallengeListItem = {
  id: string;
  title: string;
  skill: string;
  kind: Kind;
  mode: Mode;
  status: ChallengeStatus;
  /** Graded answers so far; a challenge with any can't be deleted, only retired. */
  attempts: number;
};

export type SkillOption = { value: string; label: string };

const failed = (what: string, e: { message: string } | null) => {
  if (e) throw new Error(`Couldn’t load ${what}: ${e.message}`);
};

/** Every challenge, newest first within each skill. RLS: only an admin reads drafts and keys. */
export async function getChallenges(): Promise<ChallengeListItem[]> {
  if (isTestMode) return demoChallengeList;
  const { data, error } = await (await createClient())
    .from("challenges")
    .select("id, title, kind, mode, status, skills(name), attempts(count)")
    .order("skill_id")
    .order("id");
  failed("challenges", error);
  return ((data ?? []) as unknown as {
    id: string;
    title: string;
    kind: Kind;
    mode: Mode;
    status: ChallengeStatus;
    skills: { name: string } | null;
    attempts: { count: number }[];
  }[]).map((r) => ({ id: r.id, title: r.title, kind: r.kind, mode: r.mode, status: r.status, skill: r.skills?.name ?? "", attempts: r.attempts[0]?.count ?? 0 }));
}

/** One challenge with its answer key and status, or null. */
export async function getChallenge(id: string): Promise<{ challenge: ChallengeRow; key: KeyRow | null; status: ChallengeStatus; attempts: number } | null> {
  if (isTestMode) {
    const item = demoChallengeList.find((c) => c.id === id);
    const demo = demoChallengeKeys[id];
    return item && demo ? { challenge: demo.challenge, key: demo.key, status: item.status, attempts: item.attempts } : null;
  }
  const db = await createClient();
  const [c, k] = await Promise.all([
    db.from("challenges").select("id, skill_id, kind, mode, language, title, task, code, options, minutes, status, attempts(count)").eq("id", id).maybeSingle(),
    db.from("challenge_keys").select("tests, setup_sql, solution, ordered, bug_line, fix_option, hint, rubric").eq("challenge_id", id).maybeSingle<KeyRow>(),
  ]);
  failed("the challenge", c.error);
  failed("its answer key", k.error);
  if (!c.data) return null;
  const { status, attempts, ...challenge } = c.data as unknown as ChallengeRow & { status: ChallengeStatus; attempts: { count: number }[] };
  return { challenge, key: k.data, status, attempts: attempts[0]?.count ?? 0 };
}

/** The skills a challenge can practise, for the form's picker. */
export async function getSkillOptions(): Promise<SkillOption[]> {
  if (isTestMode) return demoSkills;
  const { data, error } = await (await createClient()).from("skills").select("id, name").order("name");
  failed("skills", error);
  return (data ?? []).map((s) => ({ value: s.id, label: s.name }));
}
