// SQL live: run the student's query on a throwaway SQLite database (sql.js — SQLite compiled to
// WebAssembly, in memory, made for this one attempt and discarded) loaded with the challenge's
// tables and rows, then compare its rows with the reference query's rows on the same data.
// Nothing touches our real database.
//
// Why SQLite, not Postgres (Azim, 1 Dec): a throwaway Postgres (PGlite) peaks around 1 GB, and an
// Edge Function gets 256 MB. SQLite needs a few MB. Our challenges use plain SQL (JOIN, LEFT JOIN,
// GROUP BY, ORDER BY, LIMIT) that reads the same in both; Postgres-only syntax (ILIKE, ::casts)
// doesn't work, so challenge tasks say "SQL (SQLite)".
import initSqlJs from "sql.js/dist/sql-wasm-inline.js";
import type { Database, SqlJsStatic } from "sql.js";

import type { Check, Graded } from "./types.mts";

// What each check is worth. Only a query that returns the right rows can reach the pass mark (70).
const RUNS = 20;
const COLUMNS = 30;
const ROWS = 50;

type Rows = { columns: number; rows: string[] };

let engine: Promise<SqlJsStatic> | undefined;
const sqlite = () => (engine ??= initSqlJs());

/** Every cell as text, so 3 and 3.0 or a count and a number compare equal. */
const cell = (v: unknown) => (v === null || v === undefined ? "∅" : v instanceof Uint8Array ? `<${v.length} bytes>` : String(v));

/** Runs exactly one statement and returns its rows. A second statement is refused, not ignored. */
function run(db: Database, sql: string, ordered: boolean): Rows {
  // the iterator frees a statement when it moves on, so take the first and look at what's left
  const statements = db.iterateStatements(sql);
  const first = statements.next();
  if (first.done) throw new Error("The query is empty.");
  const stmt = first.value;
  try {
    const rest = statements.getRemainingSQL().replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").trim();
    if (rest) throw new Error("Write one query (no second statement after ;).");
    const columns = stmt.getColumnNames().length;
    const rows: string[] = [];
    while (stmt.step()) rows.push(JSON.stringify(stmt.get().map(cell)));
    return { columns, rows: ordered ? rows : [...rows].sort() };
  } finally {
    stmt.free();
  }
}

export async function gradeQuery(answer: string, setupSql: string, solution: string, ordered: boolean, hint: string): Promise<Graded> {
  const db = new (await sqlite()).Database();
  try {
    db.run(setupSql);
    const want = run(db, solution, ordered);
    db.run("PRAGMA query_only = ON;"); // from here on, nothing can be written

    let got: Rows;
    try {
      const bare = answer.replace(/--.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "");
      if (!/^\s*(select|with)\b/i.test(bare)) throw new Error("An answer here is one query: start it with SELECT (or WITH).");
      got = run(db, answer, ordered);
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      return {
        score: 0,
        checks: [
          { label: "Runs without errors", passed: false, detail: message },
          { label: "Returns the right columns", passed: false },
          { label: `Returns the right ${want.rows.length} row(s)`, passed: false },
        ],
        ...(hint ? { feedback: { kind: "hint" as const, text: hint } } : {}),
      };
    }

    const columnsOk = got.columns === want.columns;
    const rowsOk = columnsOk && got.rows.length === want.rows.length && got.rows.every((r, i) => r === want.rows[i]);
    const checks: Check[] = [
      { label: "Runs without errors", passed: true },
      columnsOk
        ? { label: "Returns the right columns", passed: true }
        : { label: "Returns the right columns", passed: false, detail: `Your query returned ${got.columns} column(s).` },
      rowsOk
        ? { label: `Returns the right ${want.rows.length} row(s)`, passed: true }
        : { label: `Returns the right ${want.rows.length} row(s)`, passed: false, detail: `Your query returned ${got.rows.length} row(s).` },
    ];
    const score = RUNS + (columnsOk ? COLUMNS : 0) + (rowsOk ? ROWS : 0);
    return rowsOk || !hint ? { score, checks } : { score, checks, feedback: { kind: "hint", text: hint } };
  } finally {
    db.close();
  }
}
