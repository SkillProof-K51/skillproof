// TEST MODE demo data for the portal's Programmes page (shared core). The six programmes are the
// real ones (supabase/seed.sql, the faculty's list); the student counts are made up, and add up to
// the students on the demo roles (lib/demo/catalogue.ts). Nothing is saved.
import type { ProgrammeRow } from "../programmes";

export const demoProgrammeRows: ProgrammeRow[] = [
  { id: "bita", name: "Cloud Computing and Application", students: 0 },
  { id: "bitc", name: "Computer Networking", students: 9 },
  { id: "bitd", name: "Database Management", students: 14 },
  { id: "bite", name: "Game Technology", students: 6 },
  { id: "bitm", name: "Interactive Media", students: 11 },
  { id: "bits", name: "Software Development", students: 30 },
];
