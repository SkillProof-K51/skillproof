import { demoRoles } from "./auth";

export const demoUsedSkillIds = ["html_css", "javascript", "git", "react", "typescript"];

// The Web demo keeps its original 72% fixture. The other roles use the seeded weights.
export const demoAlternateRoleWeights: Record<string, Record<string, number>> = {
  mobile: { git: 25, react_native: 20, rest_api: 35, testing: 20 },
  qa: { testing: 32, sql: 13, javascript: 8, test_automation: 26, rest_api: 21 },
  data: { excel: 24, sql: 25, data_vis: 35, python: 16 },
};

export const demoProfileSkills = [
  ...new Map(demoRoles.flatMap(({ roadmap }) => roadmap.map((skill) => [skill.id, skill]))).values(),
  { id: "typescript", name: "TypeScript" },
  { id: "nodejs", name: "Node.js" },
].sort((a, b) => a.name.localeCompare(b.name));
