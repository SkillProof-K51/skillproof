// TEST MODE demo data for the portal's Skills and Roles & weights pages (Module 1). The skills, the
// roles, their weights and the roadmap order are the real ones (supabase/seed.sql, from Module 1's
// job ads). The counts of what uses each skill and the descriptions are made up: the live catalogue's
// descriptions are empty until an admin writes them. Nobody here is a real student (AGENTS.md rule
// 12) and nothing is saved.
import type { RoleDetail } from "../roles";
import type { SkillUsage } from "../skill-form";
import type { SkillRow } from "../skills";

// id, name, description, then what uses it: students · micro-projects · challenges · answers · evidence · course maps
const SKILLS: [string, string, string, [number, number, number, number, number], number][] = [
  ["html_css", "HTML and CSS", "Page structure with HTML and styling with CSS.", [31, 2, 3, 96, 40], 1],
  ["javascript", "JavaScript", "Making pages interactive and writing program logic.", [26, 3, 4, 120, 52], 1],
  ["typescript", "TypeScript", "JavaScript with types, for bigger codebases.", [0, 0, 3, 0, 0], 0],
  ["react", "React", "Building user interfaces from components.", [16, 2, 3, 41, 18], 0],
  ["nodejs", "Node.js", "JavaScript on the server.", [0, 0, 3, 0, 0], 0],
  ["git", "Git", "Version control: commits, branches and merges.", [9, 1, 3, 22, 9], 0],
  ["sql", "SQL", "Asking relational databases questions.", [32, 1, 4, 105, 47], 3],
  ["python", "Python", "General-purpose programming and data work.", [10, 0, 3, 28, 12], 0],
  ["data_vis", "Data visualisation", "Turning data into charts and dashboards.", [7, 0, 3, 15, 6], 1],
  ["testing", "Testing", "Writing and running test cases to check software works.", [2, 0, 3, 5, 2], 2],
  ["php", "PHP", "Server-side web development in PHP.", [12, 1, 4, 30, 14], 1],
  ["rest_api", "REST APIs", "Building and calling web APIs.", [13, 1, 3, 31, 13], 1],
  ["react_native", "React Native", "Mobile apps built with React Native.", [6, 1, 3, 12, 5], 0],
  ["excel", "Excel", "Spreadsheets: formulas, pivot tables and charts.", [15, 0, 3, 35, 16], 0],
  ["test_automation", "Test automation", "Running tests with tools such as Selenium or Playwright.", [0, 0, 3, 0, 0], 1],
];

const byName = <T extends { name: string }>(a: T, b: T) => a.name.localeCompare(b.name);
const nameOf = (id: string) => SKILLS.find((s) => s[0] === id)?.[1] ?? id;

// id, name, description, students aiming, the roadmap in order as [skill, weight]; every role adds up to 100
const ROLES: [string, string, string, number, [string, number][]][] = [
  ["web", "Web Developer", "Front end, back end, or both", 40, [["html_css", 25], ["javascript", 20], ["sql", 15], ["php", 15], ["rest_api", 17], ["react", 8]]],
  ["data", "Data Analyst", "Queries, numbers and charts", 18, [["excel", 24], ["sql", 25], ["data_vis", 35], ["python", 16]]],
  ["mobile", "Mobile Developer", "Apps for phones", 12, [["git", 25], ["react_native", 20], ["rest_api", 35], ["testing", 20]]],
  ["qa", "QA Engineer", "Testing that software works", 0, [["testing", 32], ["sql", 13], ["javascript", 8], ["test_automation", 26], ["rest_api", 21]]],
];

const catalogue = SKILLS.map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label));

export const demoRoleDetails: RoleDetail[] = ROLES.map(([id, name, description, students, roadmap]) => ({
  id,
  name,
  description,
  students,
  roadmap: roadmap.map(([skillId, weight]) => ({ skillId, name: nameOf(skillId), weight })),
  catalogue,
})).sort(byName);

export const demoSkills: SkillRow[] = SKILLS.map(([id, name, description, [students, projects, challenges, answers, evidence], courses]) => {
  const usage: SkillUsage = { students, projects, challenges, answers, evidence };
  const roles = ROLES.flatMap(([roleId, roleName, , , roadmap]) => {
    const weight = roadmap.find(([skillId]) => skillId === id)?.[1];
    return weight === undefined ? [] : [{ id: roleId, name: roleName, weight }];
  });
  return { id, name, description, usage, roles, courses };
}).sort(byName);
