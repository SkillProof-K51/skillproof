// TEST MODE demo data for Course maps and the Curriculum gap report (Module 1, PR B).
// Matches supabase/seed.sql exactly: the four FTMK courses and their eleven confirmed skill mappings
// (the eight documented outline rows plus the three rows confirmed by lecturers on 10 Dec 2026).
import type { GapCourseInput } from "../curriculum-gap";

export const demoCourses: GapCourseInput[] = [
  { code: "BITM2113", name: "Web Application Development", skillIds: ["html_css", "javascript", "php", "sql"] },
  { code: "BITP3253", name: "Software Verification and Validation", skillIds: ["testing", "test_automation"] },
  { code: "BITP3363", name: "Data Warehousing and Business Intelligence", skillIds: ["sql", "data_vis"] },
  { code: "BITP3453", name: "Mobile Application Development", skillIds: ["rest_api", "testing", "sql"] },
];
