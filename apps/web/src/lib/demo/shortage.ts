// TEST MODE demo counts for the skill shortage report (Module 5). The weights are the real ones
// from Module 1's job ads (20261126170210_catalogue_from_job_ads.sql); the student counts are made
// up. Nothing here is a real student (AGENTS.md rule 12).
import type { SupplyRow } from "../shortage";

const role = (job_role_id: string, roleName: string, students: number, skills: [string, number, number, number][]): SupplyRow[] =>
  skills.map(([skill, weight, verified, practised], i) => ({
    job_role_id,
    role: roleName,
    skill_id: skill.toLowerCase().replace(/[^a-z]+/g, "_"),
    skill,
    position: i + 1,
    weight,
    students,
    verified,
    practised,
  }));

export const demoSupply: SupplyRow[] = [
  ...role("web", "Web Developer", 40, [
    ["HTML and CSS", 25, 22, 9],
    ["JavaScript", 20, 14, 12],
    ["REST APIs", 17, 3, 6],
    ["PHP", 15, 5, 7],
    ["SQL", 15, 11, 8],
    ["React", 8, 6, 10],
  ]),
  ...role("data", "Data Analyst", 18, [
    ["Data visualisation", 35, 2, 5],
    ["SQL", 25, 9, 4],
    ["Excel", 24, 12, 3],
    ["Python", 16, 4, 6],
  ]),
  ...role("mobile", "Mobile Developer", 12, [
    ["REST APIs", 35, 1, 3],
    ["Git", 25, 7, 2],
    ["React Native", 20, 2, 4],
    ["Testing", 20, 0, 2],
  ]),
  ...role("qa", "QA Engineer", 0, [
    ["Testing", 32, 0, 0],
    ["Test automation", 26, 0, 0],
    ["REST APIs", 21, 0, 0],
    ["SQL", 13, 0, 0],
    ["JavaScript", 8, 0, 0],
  ]),
];
