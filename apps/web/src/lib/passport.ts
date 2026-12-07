import "server-only";

import { cache } from "react";

import { demoPublicPassport, DEMO_PASSPORT_SLUG } from "./demo/passport";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

/** A skill on a public passport, with what proves it (Module 5). */
export type PublicSkill = {
  skill: string;
  status: "practised" | "verified";
  /** Different challenges passed in it, and the best score (0–100). */
  passed: number;
  best: number;
  /** Projects a mentor rated, newest first (Module 4). */
  projects: { title: string; rating: number; out_of: number; link: string | null }[];
};

/** What a visitor sees at /p/<slug>: only what the student chose to show. */
export type PublicPassport = {
  name: string;
  /** The role they work towards, e.g. "Web Developer"; null if they haven't picked one. */
  role: string | null;
  /** Verified first, then Practised, newest first. */
  skills: PublicSkill[];
};

/**
 * A public passport by its link, or null when there is none (unknown link, or the student made it
 * private). The database's public_passport() decides what leaves; this only passes it on. Cached per
 * request: the page and its title share one read.
 */
export const getPublicPassport = cache(async (slug: string): Promise<PublicPassport | null> => {
  if (isTestMode) return slug.toLowerCase() === DEMO_PASSPORT_SLUG ? demoPublicPassport : null;
  const { data, error } = await (await createClient()).rpc("public_passport", { p_slug: slug });
  if (error) throw new Error(`Couldn’t load this passport: ${error.message}`);
  return (data as PublicPassport | null) ?? null;
});
