"use server";

import { requireAccount } from "./account";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

export type FirstReviewLine = { line: string; verdict: "shown" | "unclear" | "missing"; note: string };
export type FirstReviewResult = { ok: true; lines: FirstReviewLine[] } | { ok: false; message: string };

/** Module 4: Gemini's first read of a hand-in, line by line against the rubric — advice only, the mentor rates. */
export async function getFirstReview(deliverableId: string): Promise<FirstReviewResult> {
  await requireAccount(["mentor"]);
  if (isTestMode) return { ok: false, message: "TEST MODE: no AI model is called. The sample review above is not real." };
  const { data, error } = await (await createClient()).functions.invoke("m4-first-review", { body: { deliverableId } });
  if (!error && Array.isArray(data?.lines)) return { ok: true, lines: data.lines as FirstReviewLine[] };
  // the function's own words, when it sent some
  const body = (await (error as { context?: Response } | null)?.context?.json?.().catch(() => null)) as { error?: string } | null;
  return { ok: false, message: body?.error ?? "The AI first review is unavailable right now. Rate the hand-in yourself, or try again." };
}
