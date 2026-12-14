import "server-only";

import { demoProgrammeRows } from "./demo/programmes";
import { createClient } from "./supabase/server";
import { isTestMode } from "./testMode";

/** One row of the admin's programme list (shared core): the programme and who is on it. */
export type ProgrammeRow = {
  /** The programme code in lower case ('bits'). */
  id: string;
  name: string;
  /** Students whose profile names this programme. The portal keeps a programme while there are any. */
  students: number;
};

/** Every programme with how many students are on it, by code. */
export async function getProgrammes(): Promise<ProgrammeRow[]> {
  if (isTestMode) return demoProgrammeRows;
  const { data, error } = await (await createClient()).from("programmes").select("id, name, student_profiles(count)").order("id");
  if (error) throw new Error(`Couldn’t load the programmes: ${error.message}`);
  return ((data ?? []) as unknown as { id: string; name: string; student_profiles: { count: number }[] }[]).map((p) => ({
    id: p.id,
    name: p.name,
    students: p.student_profiles[0]?.count ?? 0,
  }));
}
