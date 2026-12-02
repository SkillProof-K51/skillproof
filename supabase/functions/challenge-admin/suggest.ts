// Gemini drafts a variant of a challenge: same skill, same way of answering, a new scenario. The
// draft is never live — an admin reads it, edits it and proves it in the portal (Azim, 2 Dec).
import type { AnswerKey, ChallengeForGrading } from "../_shared/grade/index.mts";

export type Variant = {
  title: string;
  task: string;
  code: string;
  options: string[];
  key: Omit<AnswerKey, "tests"> & { tests: { label: string; expr: string; expect: unknown }[] };
};

const SYSTEM = `You write short coding practice challenges for university students (SkillProof).
You get one existing challenge and its answer key. Write ONE new variant that tests the same skill in the same way, with a different scenario and different code. Keep it the same size and difficulty.
People and data must be fictional (Malaysian names are fine). No real companies.
The way of answering ("mode") decides what you fill in:
- run (JavaScript): code = a short function with one bug; tests = 3-5 checks {label, expr (a JavaScript expression calling the function), expectJson (the expected result as JSON)}; solution = the fixed function. The buggy code must fail at least half the tests; the solution must pass all.
- query (SQL, SQLite): code = comments describing the tables, then a query with one bug; setupSql = CREATE TABLE and INSERT statements; solution = the correct SELECT; ordered = true only if row order matters.
- pick: code = 3-9 lines with exactly one buggy line; options = 3 one-line fixes for that line (one right); bugLine = the buggy line number (1-based); fixOption = the index of the right fix (0-based).
- explain: code = 3-12 lines to explain (or empty for a concept question); rubric = 3 or 4 points {point, weight}, weights adding up to 100, each point one specific thing a good answer says.
Always: title (under 60 characters), task (one or two sentences: what to do), hint (one sentence shown after a miss, never the answer itself).
Reply as JSON only.`;

const SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    task: { type: "STRING" },
    code: { type: "STRING" },
    hint: { type: "STRING" },
    options: { type: "ARRAY", items: { type: "STRING" } },
    bugLine: { type: "INTEGER" },
    fixOption: { type: "INTEGER" },
    tests: {
      type: "ARRAY",
      items: { type: "OBJECT", properties: { label: { type: "STRING" }, expr: { type: "STRING" }, expectJson: { type: "STRING" } }, required: ["label", "expr", "expectJson"] },
    },
    solution: { type: "STRING" },
    setupSql: { type: "STRING" },
    ordered: { type: "BOOLEAN" },
    rubric: {
      type: "ARRAY",
      items: { type: "OBJECT", properties: { point: { type: "STRING" }, weight: { type: "INTEGER" } }, required: ["point", "weight"] },
    },
  },
  required: ["title", "task", "code", "hint"],
};

type Draft = {
  title: string;
  task: string;
  code: string;
  hint: string;
  options?: string[];
  bugLine?: number;
  fixOption?: number;
  tests?: { label: string; expr: string; expectJson: string }[];
  solution?: string;
  setupSql?: string;
  ordered?: boolean;
  rubric?: { point: string; weight: number }[];
};

const clip = (s: unknown, n: number) => String(s ?? "").trim().slice(0, n);

export async function suggestVariant(
  { apiKey, model, timeoutMs = 30000 }: { apiKey: string; model: string; timeoutMs?: number },
  challenge: ChallengeForGrading & { title: string },
  key: AnswerKey,
): Promise<Variant> {
  const example = JSON.stringify({ mode: challenge.mode, language: challenge.language, title: challenge.title, task: challenge.task, code: challenge.code, options: challenge.options, key });
  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: "user", parts: [{ text: `Mode: ${challenge.mode}. The existing challenge:\n${example}` }] }],
        generationConfig: { temperature: 0.9, responseMimeType: "application/json", responseSchema: SCHEMA },
      }),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch {
    throw new Error("The AI didn't answer in time. Try again.");
  }
  if (res.status === 429) throw new Error("The AI is busy (its free quota). Try again in a minute.");
  if (!res.ok) throw new Error(`The AI isn't available right now (${res.status}).`);

  let d: Draft;
  try {
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: string }[] } }[] };
    d = JSON.parse(body.candidates?.[0]?.content?.parts?.map((p) => p.text ?? "").join("") ?? "") as Draft;
  } catch {
    throw new Error("The AI's draft couldn't be read. Try again.");
  }

  const tests = (d.tests ?? []).slice(0, 6).map((t) => {
    let expect: unknown;
    try {
      expect = JSON.parse(t.expectJson);
    } catch {
      expect = t.expectJson;
    }
    return { label: clip(t.label, 120), expr: clip(t.expr, 400), expect };
  });
  return {
    title: clip(d.title, 120) || "New variant",
    task: clip(d.task, 600) || challenge.task,
    code: clip(d.code, 8000),
    options: challenge.mode === "pick" ? (d.options ?? []).slice(0, 4).map((o) => clip(o, 300)) : [],
    key: {
      tests: challenge.mode === "run" ? tests : [],
      setup_sql: challenge.mode === "query" ? clip(d.setupSql, 20000) : "",
      solution: challenge.mode === "run" || challenge.mode === "query" ? clip(d.solution, 8000) : "",
      ordered: challenge.mode === "query" ? !!d.ordered : false,
      bug_line: challenge.mode === "pick" && Number.isInteger(d.bugLine) ? d.bugLine! : null,
      fix_option: challenge.mode === "pick" && Number.isInteger(d.fixOption) ? d.fixOption! : null,
      hint: clip(d.hint, 400),
      rubric: challenge.mode === "explain" ? (d.rubric ?? []).slice(0, 6).map((r) => ({ point: clip(r.point, 300), weight: Math.round(Number(r.weight) || 0) })) : [],
    },
  };
}
