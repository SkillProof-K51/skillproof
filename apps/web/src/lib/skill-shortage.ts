import "server-only";

import { demoSupply } from "./demo/shortage";
import { shortageReport, type ShortageReport, type SupplyRow } from "./shortage";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

/**
 * The skill shortage report (Module 5): the database's counts (skill_supply(): admins and
 * coordinators only, totals only), scored in one place (lib/shortage.ts).
 */
export async function getSkillShortage(): Promise<ShortageReport> {
  if (isTestMode) return shortageReport(demoSupply);
  const { data, error } = await (await createClient()).rpc("skill_supply");
  if (error) throw new Error(`Couldn’t load the skill shortage report: ${error.message}`);
  return shortageReport((data ?? []) as SupplyRow[]);
}
