// The portal's programme form (shared core): what the admin typed → a programmes row, or a message
// per field; and why a programme can't be deleted yet. Plain TypeScript with no imports, so the
// form, the server action and scripts/db-check.mjs all load this one file. The database checks
// again: its constraints (programmes.id and name) are the same rules.

export type ProgrammeValues = { id: string; name: string };
export type ProgrammeErrors = Partial<Record<keyof ProgrammeValues, string>>;

/** The programme code in lower case ('bits'): programmes.id's check. The portal shows it in capitals. */
export const PROGRAMME_ID_PATTERN = /^[a-z0-9_]{2,40}$/;
export const PROGRAMME_NAME_MAX = 80;

const length = (s: string) => [...s].length; // characters, as Postgres counts them

/**
 * A new programme needs a valid code, typed in any case and kept in lower case; an existing one
 * keeps its code (students point at it).
 */
export function parseProgrammeForm(values: ProgrammeValues, isNew: boolean): { ok: true; programme: ProgrammeValues } | { ok: false; errors: ProgrammeErrors } {
  const programme = { id: values.id.trim().toLowerCase(), name: values.name.trim() };
  const errors: ProgrammeErrors = {};
  if (isNew && !PROGRAMME_ID_PATTERN.test(programme.id)) errors.id = "Use 2 to 40 letters, digits or underscores, like BITS.";
  if (!programme.name) errors.name = "Enter the programme’s name.";
  else if (length(programme.name) > PROGRAMME_NAME_MAX) errors.name = `Keep the name to ${PROGRAMME_NAME_MAX} characters or fewer (it is ${length(programme.name)}).`;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, programme };
}

/**
 * Why a programme can't be deleted yet, or null. The database would let it go (a student's
 * programme just becomes empty), but then those students' profiles would show none, so the portal
 * keeps a programme while any student is on it.
 */
export function programmeRefusal(students: number): string | null {
  if (students <= 0) return null;
  return `This programme can’t be deleted: ${students} ${students === 1 ? "student is" : "students are"} on it, and their profile would be left with no programme. It can go once no student is on it.`;
}
