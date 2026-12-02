// Fix the bug (JavaScript): run the student's code against the challenge's hidden tests inside
// QuickJS compiled to WebAssembly — a separate JavaScript engine with no network, no files and no
// access to the server's own globals. Each test gets a fresh engine with a memory cap and a
// deadline, so an endless loop or a huge array fails that test instead of hanging the server.
import { newQuickJSWASMModuleFromVariant, shouldInterruptAfterDeadline, type QuickJSWASMModule } from "quickjs-emscripten-core";
import variant from "@jitl/quickjs-singlefile-mjs-release-sync";

import type { Check, Graded, RunTest } from "./types.mts";

const MEMORY = 16 * 1024 * 1024; // bytes per test
const STACK = 512 * 1024;
const DEADLINE_MS = 300; // per test; Edge Functions allow ~2 s of CPU per request

let engine: Promise<QuickJSWASMModule> | undefined;
const quickjs = () => (engine ??= newQuickJSWASMModuleFromVariant(variant));

/** Same JSON value? (the tests compare plain data: numbers, strings, arrays, objects) */
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Runs `code`, then `expr`, in a fresh sandbox. Returns the value as JSON text, or the error. */
async function evaluate(code: string, expr: string): Promise<{ json?: string; error?: string }> {
  const runtime = (await quickjs()).newRuntime();
  runtime.setMemoryLimit(MEMORY);
  runtime.setMaxStackSize(STACK);
  runtime.setInterruptHandler(shouldInterruptAfterDeadline(Date.now() + DEADLINE_MS));
  const vm = runtime.newContext();
  try {
    const loaded = vm.evalCode(code, "answer.js");
    if (loaded.error) {
      const error = vm.dump(loaded.error);
      loaded.error.dispose();
      return { error: describe(error) };
    }
    loaded.value.dispose();
    // the test's expression runs as its own script, so the student's code can't swallow it
    const result = vm.evalCode(`JSON.stringify((${expr}))`, "test.js");
    if (result.error) {
      const error = vm.dump(result.error);
      result.error.dispose();
      return { error: describe(error) };
    }
    const json = vm.dump(result.value);
    result.value.dispose();
    return { json: typeof json === "string" ? json : "undefined" };
  } finally {
    vm.dispose();
    runtime.dispose();
  }
}

function describe(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    const e = error as { name?: string; message?: string };
    if (e.message === "interrupted") return "It took too long (an endless loop?)";
    return `${e.name ?? "Error"}: ${e.message}`;
  }
  return String(error);
}

/** Score = the share of hidden tests passed, 0–100. */
export async function gradeRun(answer: string, tests: RunTest[], hint: string): Promise<Graded> {
  if (tests.length === 0) throw new Error("this challenge has no tests yet");
  const checks: Check[] = [];
  for (const t of tests) {
    const { json, error } = await evaluate(answer, t.expr);
    if (error) {
      checks.push({ label: t.label, passed: false, detail: error });
      continue;
    }
    const got = json === "undefined" || json === undefined ? undefined : JSON.parse(json);
    const passed = same(got, t.expect);
    checks.push(passed ? { label: t.label, passed } : { label: t.label, passed, detail: `Your code returned ${json}.` });
  }
  const score = Math.round((100 * checks.filter((c) => c.passed).length) / checks.length);
  const allPassed = checks.every((c) => c.passed);
  return allPassed || !hint ? { score, checks } : { score, checks, feedback: { kind: "hint", text: hint } };
}
