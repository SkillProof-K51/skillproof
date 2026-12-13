import type { LearningStep } from "../aiSuggestions";
import type { Project } from "../projects";
import type { ReadinessSkill } from "../readiness";

const sampleResources: Partial<Record<string, LearningStep["resource"]>> = {
  "Node.js": { title: "Learn Node.js", url: "https://nodejs.org/en/learn" },
  React: { title: "React Quick Start", url: "https://react.dev/learn" },
  TypeScript: { title: "TypeScript handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html" },
};
const introductoryResource = {
  title: "Free programming lessons",
  url: "https://www.freecodecamp.org/learn/",
};

export function demoRoadmap(skills: ReadinessSkill[]): LearningStep[] {
  const pending = skills.filter(({ status }) => status !== "verified");
  // These sample suggestions are deterministic and never call Gemini.
  return [...pending.filter(({ status }) => status === "not_yet"), ...pending.filter(({ status }) => status === "practised")]
    .slice(0, 3)
    .map(({ id, name, status }) => ({
      id, name, status,
      why: status === "practised"
        ? `Use ${name} in a small project to build on the practice you already have.`
        : `Start with a short ${name} exercise to build experience for your target role.`,
      resource: sampleResources[name] ?? introductoryResource,
    }));
}

export function demoMatchExplanation(skills: Project["requiredSkills"]): [string, string] {
  const verified = skills.filter(({ status }) => status === "verified").map(({ name }) => name);
  const practised = skills.filter(({ status }) => status === "practised").map(({ name }) => name);
  const missing = skills.filter(({ status }) => status === "not_yet").map(({ name }) => name);
  const credits = [
    verified.length ? `Verified skills (${verified.join(", ")}) count in full` : "",
    practised.length ? `Practised skills (${practised.join(", ")}) count half` : "",
  ].filter(Boolean);
  return [
    credits.length ? `${credits.join(" and ")}.` : "None of the required skills contribute credit yet.",
    missing.length ? `You still need practice in ${missing.join(", ")}.` : "All required skills have at least some evidence.",
  ];
}
