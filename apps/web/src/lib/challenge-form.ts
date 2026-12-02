// The portal's challenge form (Module 3): what the admin typed → a challenges row and its answer
// key, or a message per field. Plain TypeScript, so the server action validates and the form shows
// the same words. The database checks again (its constraints); the grader proves it before live.

export type Mode = "run" | "pick" | "query" | "explain";
export type Kind = "fix_bug" | "sql_live" | "explain_it";

/** How each way of answering is labelled in the portal, and the challenge kind it belongs to. */
export const MODES: { value: Mode; label: string; kind: Kind }[] = [
  { value: "run", label: "Fix the bug · run (JavaScript, hidden tests)", kind: "fix_bug" },
  { value: "pick", label: "Fix the bug · tap the line, pick the fix", kind: "fix_bug" },
  { value: "query", label: "SQL live · write a query (SQLite)", kind: "sql_live" },
  { value: "explain", label: "Explain it · graded by AI against a rubric", kind: "explain_it" },
];

/** What the form shows for one challenge: every field as text, so it can be typed back. */
export type ChallengeFormValues = {
  id: string;
  skill_id: string;
  mode: Mode;
  language: string;
  title: string;
  task: string;
  code: string;
  minutes: string;
  hint: string;
  /** run: [{ "label", "expr", "expect" }] as JSON */
  tests: string;
  /** run: the fixed code · query: the reference query */
  solution: string;
  /** query */
  setup_sql: string;
  ordered: boolean;
  /** pick: one fix per line, the buggy line (1-based) and the right fix (1-based, as numbered on screen) */
  options: string;
  bug_line: string;
  fix_option: string;
  /** explain: one point per line, "40 | Says the loop stops one early" */
  rubric: string;
};

export type ChallengeRow = {
  id: string;
  skill_id: string;
  kind: Kind;
  mode: Mode;
  language: string;
  title: string;
  task: string;
  code: string;
  options: string[];
  minutes: number;
};
export type KeyRow = {
  tests: unknown[];
  setup_sql: string;
  solution: string;
  ordered: boolean;
  bug_line: number | null;
  fix_option: number | null;
  hint: string;
  rubric: { point: string; weight: number }[];
};

export const emptyChallenge: ChallengeFormValues = {
  id: "",
  skill_id: "",
  mode: "pick",
  language: "",
  title: "",
  task: "",
  code: "",
  minutes: "3",
  hint: "",
  tests: "[]",
  solution: "",
  setup_sql: "",
  ordered: false,
  options: "",
  bug_line: "",
  fix_option: "",
  rubric: "",
};

/** A stored challenge and key → the form's text. */
export function toFormValues(c: ChallengeRow, k: KeyRow | null): ChallengeFormValues {
  return {
    id: c.id,
    skill_id: c.skill_id,
    mode: c.mode,
    language: c.language,
    title: c.title,
    task: c.task,
    code: c.code,
    minutes: String(c.minutes),
    hint: k?.hint ?? "",
    tests: JSON.stringify(k?.tests ?? [], null, 2),
    solution: k?.solution ?? "",
    setup_sql: k?.setup_sql ?? "",
    ordered: k?.ordered ?? false,
    options: c.options.join("\n"),
    bug_line: k?.bug_line ? String(k.bug_line) : "",
    fix_option: k?.fix_option !== null && k?.fix_option !== undefined ? String(k.fix_option + 1) : "",
    rubric: (k?.rubric ?? []).map((r) => `${r.weight} | ${r.point}`).join("\n"),
  };
}

export type Parsed = { ok: true; challenge: ChallengeRow; key: KeyRow } | { ok: false; errors: Partial<Record<keyof ChallengeFormValues, string>> };

const lines = (s: string) => s.split("\n").map((l) => l.trim()).filter(Boolean);

/** Checks the form and builds the rows. Every message says what to do. */
export function parseChallengeForm(v: ChallengeFormValues): Parsed {
  const errors: Partial<Record<keyof ChallengeFormValues, string>> = {};
  const mode = MODES.find((m) => m.value === v.mode);
  if (!mode) errors.mode = "Pick how the student answers.";
  if (!/^[a-z0-9-]{2,60}$/.test(v.id)) errors.id = "2–60 lower-case letters, numbers and dashes, e.g. js-basket-total.";
  if (!v.skill_id) errors.skill_id = "Pick the skill it practises.";
  const language = v.mode === "run" ? "javascript" : v.mode === "query" ? "sql" : v.language.trim().toLowerCase();
  if (!/^[a-z_]{2,20}$/.test(language)) errors.language = "The code's language in lower case, e.g. php, python, excel.";
  if (!v.title.trim() || v.title.length > 120) errors.title = "A title of up to 120 characters.";
  if (!v.task.trim() || v.task.length > 600) errors.task = "Say what to do, in up to 600 characters.";
  if (v.code.length > 8000) errors.code = "Keep the code under 8,000 characters.";
  const minutes = Number(v.minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 30) errors.minutes = "A whole number of minutes, 1 to 30.";
  if (v.hint.length > 400) errors.hint = "Keep the hint under 400 characters.";

  const key: KeyRow = { tests: [], setup_sql: "", solution: "", ordered: false, bug_line: null, fix_option: null, hint: v.hint.trim(), rubric: [] };
  let options: string[] = [];

  if (v.mode === "run") {
    if (!v.code.trim()) errors.code = "The buggy code the student starts from.";
    try {
      const tests = JSON.parse(v.tests || "[]") as { label?: unknown; expr?: unknown }[];
      if (!Array.isArray(tests) || tests.length < 2 || !tests.every((t) => typeof t?.label === "string" && typeof t?.expr === "string" && "expect" in t)) throw new Error();
      key.tests = tests;
    } catch {
      errors.tests = 'At least 2 tests as JSON: [{ "label": "Adds three items", "expr": "total([…])", "expect": 15 }].';
    }
    if (!v.solution.trim()) errors.solution = "The fixed code. The proof runs it: it must pass every test.";
    key.solution = v.solution;
  } else if (v.mode === "query") {
    if (!v.code.trim()) errors.code = "The tables (as comments) and the query with the bug.";
    if (!v.setup_sql.trim()) errors.setup_sql = "CREATE TABLE and INSERT statements for the practice copy.";
    if (!/^\s*(select|with)\b/i.test(v.solution)) errors.solution = "The reference query, starting with SELECT (or WITH).";
    key.setup_sql = v.setup_sql;
    key.solution = v.solution;
    key.ordered = v.ordered;
  } else if (v.mode === "pick") {
    options = lines(v.options);
    if (options.length < 2 || options.length > 4) errors.options = "2 to 4 fixes, one per line.";
    const codeLines = v.code.split("\n").length;
    const bug = Number(v.bug_line);
    if (!v.code.trim()) errors.code = "The code with one buggy line.";
    else if (!Number.isInteger(bug) || bug < 1 || bug > codeLines) errors.bug_line = `The buggy line's number, 1 to ${codeLines}.`;
    const fix = Number(v.fix_option);
    if (!Number.isInteger(fix) || fix < 1 || fix > Math.max(options.length, 1)) errors.fix_option = `Which fix is right, 1 to ${options.length || "the number of fixes"}.`;
    key.bug_line = Number.isInteger(bug) ? bug : null;
    key.fix_option = Number.isInteger(fix) ? fix - 1 : null;
  } else if (v.mode === "explain") {
    const points = lines(v.rubric).map((l) => {
      const m = l.match(/^(\d{1,3})\s*\|\s*(.+)$/);
      return m ? { weight: Number(m[1]), point: m[2].trim() } : null;
    });
    const sum = points.reduce((t, p) => t + (p?.weight ?? 0), 0);
    if (points.some((p) => !p) || points.length < 3 || points.length > 4 || sum !== 100) {
      errors.rubric = `3 or 4 lines like "40 | Says the loop stops one early", weights adding up to 100${points.length ? ` (now ${sum})` : ""}.`;
    } else {
      key.rubric = points as { weight: number; point: string }[];
    }
  }

  if (Object.keys(errors).length || !mode) return { ok: false, errors };
  return {
    ok: true,
    challenge: { id: v.id, skill_id: v.skill_id, kind: mode.kind, mode: mode.value, language, title: v.title.trim(), task: v.task.trim(), code: v.code, options, minutes },
    key,
  };
}
