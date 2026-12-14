// TEST MODE demo data for Course maps and the Curriculum gap report (Module 1, PR B).
// Matches supabase/seed.sql exactly: the four FTMK courses and the eight skills their outlines name
// (the research workbook's "Documented" rows). The three "Needs verification" rows (Web SQL, Mobile
// SQL, QA test automation) stay out so the gap report never counts a guess.
import type { GapCourseInput } from "../curriculum-gap";

export const demoCourses: GapCourseInput[] = [
  { code: "BITM2113", name: "Web Application Development", skillIds: ["html_css", "javascript", "php"] },
  { code: "BITP3253", name: "Software Verification and Validation", skillIds: ["testing"] },
  { code: "BITP3363", name: "Data Warehousing and Business Intelligence", skillIds: ["sql", "data_vis"] },
  { code: "BITP3453", name: "Mobile Application Development", skillIds: ["rest_api", "testing"] },
];
