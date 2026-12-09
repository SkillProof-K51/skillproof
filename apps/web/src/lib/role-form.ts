// The portal's role form (Module 1): what the admin typed → a job_roles row, or a message per field;
// and why a role can't be deleted yet. Plain TypeScript with no imports, so the form, the server
// action and scripts/db-check.mjs all load this one file. The database checks again: its
// constraints (job_roles.id, name and description) are the same rules.

export type RoleValues = { id: string; name: string; description: string };
export type RoleErrors = Partial<Record<keyof RoleValues, string>>;

/** A short code the seed and the app name ('web', 'qa'): job_roles.id's check. */
export const ROLE_ID_PATTERN = /^[a-z0-9_]{2,40}$/;
export const ROLE_NAME_MAX = 60;
export const ROLE_DESCRIPTION_MAX = 300;

const length = (s: string) => [...s].length; // characters, as Postgres counts them

/** A new role needs a valid id; an existing one keeps its id (students and roadmaps point at it). */
export function parseRoleForm(values: RoleValues, isNew: boolean): { ok: true; role: RoleValues } | { ok: false; errors: RoleErrors } {
  const role = { id: values.id.trim(), name: values.name.trim(), description: values.description.trim() };
  const errors: RoleErrors = {};
  if (isNew && !ROLE_ID_PATTERN.test(role.id)) errors.id = "Use 2 to 40 lower-case letters, digits or underscores, like web_developer.";
  if (!role.name) errors.name = "Enter the role’s name.";
  else if (length(role.name) > ROLE_NAME_MAX) errors.name = `Keep the name to ${ROLE_NAME_MAX} characters or fewer (it is ${length(role.name)}).`;
  if (length(role.description) > ROLE_DESCRIPTION_MAX) errors.description = `Keep the description to ${ROLE_DESCRIPTION_MAX} characters or fewer (it is ${length(role.description)}).`;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, role };
}

/**
 * Why a role can't be deleted yet, or null. The database would let it go (a student's target role
 * just becomes empty), but then those students would be left with no roadmap and no Readiness %, so
 * the portal keeps a role while any student aims at it.
 */
export function roleRefusal(students: number): string | null {
  if (students <= 0) return null;
  return `This role can’t be deleted: ${students} ${students === 1 ? "student aims" : "students aim"} at it, and they would be left without a roadmap. It can go once no student aims at it.`;
}
