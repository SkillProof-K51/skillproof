import type { PublicPassport } from "../passport";

// Fictional persona (AGENTS.md rule 12): Aina Sofea, as the app's demo passport shows her — the
// four skills she shows (TypeScript is hidden). Open it at /p/aina-sofea-7k3q9m in TEST MODE.
export const DEMO_PASSPORT_SLUG = "aina-sofea-7k3q9m";

export const demoPublicPassport: PublicPassport = {
  name: "Aina Sofea",
  role: "Web Developer",
  skills: [
    { skill: "HTML and CSS", status: "verified", passed: 3, best: 88, projects: [{ title: "Recipe card layout (sample)", rating: 4, out_of: 5, link: null }] },
    { skill: "JavaScript", status: "verified", passed: 4, best: 95, projects: [{ title: "Event RSVP form (sample)", rating: 5, out_of: 5, link: null }] },
    { skill: "Git", status: "verified", passed: 3, best: 90, projects: [{ title: "Team repo workflow (sample)", rating: 4, out_of: 5, link: null }] },
    { skill: "React", status: "practised", passed: 3, best: 92, projects: [] },
  ],
};
