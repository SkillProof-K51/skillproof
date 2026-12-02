// TEST MODE demo data for the portal's Challenges page and the practice report (Module 3).
// Fictional people only (AGENTS.md rule 12). Nothing here is saved.
import type { ChallengeRow, KeyRow } from "../challenge-form";
import type { ChallengeListItem, SkillOption } from "../challenges";
import type { PracticeRow } from "../practice-report";

export const demoSkills: SkillOption[] = [
  { value: "javascript", label: "JavaScript" },
  { value: "php", label: "PHP" },
  { value: "sql", label: "SQL" },
];

export const demoChallengeList: ChallengeListItem[] = [
  { id: "js-basket-total", title: "Fix the basket total", skill: "JavaScript", kind: "fix_bug", mode: "run", status: "live", attempts: 42 },
  { id: "js-explain-var-loop", title: "What does it print?", skill: "JavaScript", kind: "explain_it", mode: "explain", status: "live", attempts: 17 },
  { id: "php-cart-sum", title: "Why is the total wrong?", skill: "PHP", kind: "fix_bug", mode: "pick", status: "live", attempts: 23 },
  { id: "php-cart-sum-v2", title: "Why is the score wrong? (AI draft)", skill: "PHP", kind: "fix_bug", mode: "pick", status: "draft", attempts: 0 },
  { id: "sql-no-orders", title: "Find customers with no orders", skill: "SQL", kind: "sql_live", mode: "query", status: "retired", attempts: 31 },
];

export const demoChallengeKeys: Record<string, { challenge: ChallengeRow; key: KeyRow }> = {
  "php-cart-sum-v2": {
    challenge: {
      id: "php-cart-sum-v2",
      skill_id: "php",
      kind: "fix_bug",
      mode: "pick",
      language: "php",
      title: "Why is the score wrong? (AI draft)",
      task: "totalScore([70, 80]) returns 80 instead of 150. Tap the line with the bug, then pick the fix.",
      code: "<?php\nfunction totalScore(array $scores): int {\n    $sum = 0;\n    foreach ($scores as $s) {\n        $sum = $s;\n    }\n    return $sum;\n}",
      options: ["$sum += $s;", "$s += $sum;", "$sum = $sum;"],
      minutes: 2,
    },
    key: { tests: [], setup_sql: "", solution: "", ordered: false, bug_line: 5, fix_option: 0, hint: "Line 5 replaces the sum instead of adding to it.", rubric: [] },
  },
  "js-explain-var-loop": {
    challenge: {
      id: "js-explain-var-loop",
      skill_id: "javascript",
      kind: "explain_it",
      mode: "explain",
      language: "javascript",
      title: "What does it print?",
      task: "Explain what this code prints, and why.",
      code: "const getters = [];\nfor (var i = 0; i < 3; i++) {\n  getters.push(() => i);\n}\nconsole.log(getters.map((get) => get()));",
      options: [],
      minutes: 4,
    },
    key: {
      tests: [],
      setup_sql: "",
      solution: "",
      ordered: false,
      bug_line: null,
      fix_option: null,
      hint: "When do the little functions run?",
      rubric: [
        { point: "Says it prints [3, 3, 3]", weight: 30 },
        { point: "Explains var gives one shared i", weight: 40 },
        { point: "Says let gives each turn its own i", weight: 30 },
      ],
    },
  },
};

const row = (student: string, skill: string, attempts: number, passed: number, avg: number, days: number | null): PracticeRow => ({
  student_id: student,
  student,
  skill_id: skill,
  skill,
  attempts,
  passed,
  pass_rate: Math.round((100 * passed) / attempts),
  average_score: avg,
  status: days === null ? "not_yet" : "practised",
  days_to_practised: days,
});

export const demoPracticeRows: PracticeRow[] = [
  row("Aina Sofea", "JavaScript", 5, 3, 81, 2),
  row("Aina Sofea", "SQL", 4, 3, 78, 1),
  row("Hafiz Rahman", "JavaScript", 7, 3, 64, 6),
  row("Hafiz Rahman", "PHP", 2, 1, 55, null),
  row("Nur Aisyah", "SQL", 3, 3, 92, 0),
  row("Nur Aisyah", "Excel", 1, 0, 40, null),
];
