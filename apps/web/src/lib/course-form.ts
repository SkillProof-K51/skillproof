// The portal's course form (Module 1, PR B): what the coordinator or admin typed → a courses row,
// or a message per field. Plain TypeScript with no imports, so the form, the server action and
// scripts/db-check.mjs all load this one file. The database checks again: courses.code and
// courses.name have the exact same constraints (20261202163658_m1_course_map.sql).

export type CourseValues = { code: string; name: string };
export type CourseErrors = Partial<Record<keyof CourseValues, string>>;

/** Faculty course code without spaces, e.g. BITM2113 (courses.code's check). */
export const COURSE_CODE_PATTERN = /^[A-Z0-9]{4,12}$/;
export const COURSE_NAME_MAX = 120;

const length = (s: string) => [...s].length; // characters, as Postgres char_length() counts them

/** Checks a course's code and name for both adding and editing (a course code can be corrected). */
export function parseCourseForm(values: CourseValues): { ok: true; course: CourseValues } | { ok: false; errors: CourseErrors } {
  const course = { code: values.code.trim(), name: values.name.trim() };
  const errors: CourseErrors = {};
  if (!COURSE_CODE_PATTERN.test(course.code)) {
    errors.code = "Use 4 to 12 capital letters and digits, with no spaces — like BITM2113.";
  }
  if (!course.name) errors.name = "Enter the course’s name.";
  else if (length(course.name) > COURSE_NAME_MAX) {
    errors.name = `Keep the name to ${COURSE_NAME_MAX} characters or fewer (it is ${length(course.name)}).`;
  }
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, course };
}
