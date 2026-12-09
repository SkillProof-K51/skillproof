// The portal's skill form (Module 1): what the admin typed → a skills row, or a message per field;
// and the database's refusal to delete a skill that is in use, in plain words (AGENTS.md rule 11).
// Plain TypeScript with no imports, so the form, the server action and scripts/db-check.mjs all load
// this one file. The database checks again: its constraints are the same rules.

export type SkillValues = { id: string; name: string; description: string };
export type SkillErrors = Partial<Record<keyof SkillValues, string>>;

/** The id is a short code the seed, the app and the challenges all name (skills.id's check). */
export const SKILL_ID_PATTERN = /^[a-z0-9_]{2,40}$/;
export const NAME_MAX = 60;
export const DESCRIPTION_MAX = 300;

const length = (s: string) => [...s].length; // characters, as Postgres counts them

/** "React Native" → "react_native": a first guess at the id while the name is typed. */
export function skillIdFromName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
}

/** A new skill needs a valid id; an existing one keeps its id (answers and roadmaps point at it). */
export function parseSkillForm(values: SkillValues, isNew: boolean): { ok: true; skill: SkillValues } | { ok: false; errors: SkillErrors } {
  const skill = { id: values.id.trim(), name: values.name.trim(), description: values.description.trim() };
  const errors: SkillErrors = {};
  if (isNew && !SKILL_ID_PATTERN.test(skill.id)) errors.id = "Use 2 to 40 lower-case letters, digits or underscores, like react_native.";
  if (!skill.name) errors.name = "Enter the skill’s name.";
  else if (length(skill.name) > NAME_MAX) errors.name = `Keep the name to ${NAME_MAX} characters or fewer (it is ${length(skill.name)}).`;
  if (length(skill.description) > DESCRIPTION_MAX) errors.description = `Keep the description to ${DESCRIPTION_MAX} characters or fewer (it is ${length(skill.description)}).`;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, skill };
}

/** How much of the platform points at a skill, for the delete warning. Each count is a table below. */
export type SkillUsage = { students: number; projects: number; challenges: number; answers: number; evidence: number };

// The five tables whose key to skills is "on delete restrict": the database refuses to delete a
// skill any of them still points at. (Course maps and passport settings cascade, so a skill on those
// can go and leaves them; roadmaps cascade too, but the portal keeps a skill that is on one: below.)
// `reason` finishes "This skill can’t be deleted: …".
const BLOCKERS: { table: string; key: keyof SkillUsage; reason: string; count: (n: number) => string }[] = [
  { table: "student_skills", key: "students", reason: "students already hold it (it is part of their progress)", count: (n) => `${n} ${n === 1 ? "student holds" : "students hold"} it` },
  { table: "micro_project_skills", key: "projects", reason: "a micro-project needs it", count: (n) => `${n} ${n === 1 ? "micro-project needs" : "micro-projects need"} it` },
  { table: "challenges", key: "challenges", reason: "challenges are written for it", count: (n) => `${n} ${n === 1 ? "challenge is" : "challenges are"} written for it` },
  { table: "attempts", key: "answers", reason: "students have answered challenges for it", count: (n) => `${n} ${n === 1 ? "answer was" : "answers were"} given for it` },
  { table: "evidence_items", key: "evidence", reason: "students’ passports hold evidence for it", count: (n) => `${n} ${n === 1 ? "piece of passport evidence points" : "pieces of passport evidence point"} at it` },
];

/** "A", "A and B", "A, B and C". */
export function joinNames(names: string[]): string {
  return names.length < 2 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/**
 * Roadmaps are the portal's own rule, not the database's (job_role_skills cascades): a skill still
 * on a roadmap stays until it is taken off, so no role is left with weights that don't add up to 100.
 */
const onRoadmaps = (roles: string[]) => `it is on the ${joinNames(roles)} ${roles.length === 1 ? "roadmap" : "roadmaps"}`;

/**
 * What will stop the delete, with counts, before anyone presses it: ["14 students hold it", …].
 * `roadmaps` names the roles whose roadmap it is on.
 */
export function skillBlockers(usage: SkillUsage, roadmaps: string[] = []): string[] {
  const blocked = BLOCKERS.filter((b) => usage[b.key] > 0).map((b) => b.count(usage[b.key]));
  return roadmaps.length ? [...blocked, onRoadmaps(roadmaps)] : blocked;
}

/** The refusal for a skill still on a roadmap; null when it is on none. */
export function roadmapRefusal(roadmaps: string[]): string | null {
  return roadmaps.length ? `This skill can’t be deleted: ${onRoadmaps(roadmaps)}. Take it off ${roadmaps.length === 1 ? "that roadmap" : "those roadmaps"} first, in Roles & weights.` : null;
}

/** The table that would refuse first, in the database's own order of asking; null when none would. */
export function firstBlockingTable(usage: SkillUsage): string | null {
  return BLOCKERS.find((b) => usage[b.key] > 0)?.table ?? null;
}

/**
 * Why the database said no to a delete, finishing "This skill can’t be deleted: …"; null when the
 * error isn't a refusal (so the caller shows the error as it is). Postgres names the table that still
 * points at the skill, in `details` (Supabase) and at the end of the message.
 */
export function skillRefusal(error: { code?: string | null; message?: string | null; details?: string | null }): string | null {
  if (error.code !== "23001" && error.code !== "23503") return null;
  const table =
    /referenced from table "([a-z0-9_]+)"/.exec(error.details ?? "")?.[1] ??
    [...(error.message ?? "").matchAll(/table "([a-z0-9_]+)"/g)].map((m) => m[1]).filter((t) => t !== "skills").pop();
  const known = BLOCKERS.find((b) => b.table === table);
  return known ? known.reason : `other data${table ? ` (${table})` : ""} still points at it`;
}

/** The sentence shown for a refusal: the reason, then what that means. */
export const refusalMessage = (reason: string) => `This skill can’t be deleted: ${reason}. The database keeps a skill that is in use.`;
