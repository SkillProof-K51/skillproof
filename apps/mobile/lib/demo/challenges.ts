import type { Challenge, ChallengeDetail, ChallengeResult, ChallengesData, SkillProgress, TodaysChallenge } from "../challenges";

// Fictional persona (AGENTS.md rule 12): Aina Sofea, BITS student on the Web Developer path.
// Scores are illustrative — the real ones come from the Module 3 challenge scorer.

/** Today's challenge — Home shows the same one. Passing it makes Node.js Practised (2 → 3 of 3). */
export const demoToday: TodaysChallenge = {
  id: "node-reduce-total",
  title: "Fix the bug in this Node.js function",
  preview: ["function total(items) {", "  return items.reduce((s, i) =>", "    s + i.price);", "}"],
  skill: "Node.js",
  passed: 2,
  of: 3,
  minutes: 3,
};

export const demoChallenges: ChallengesData = {
  passesToPractise: 3,
  today: demoToday,
  // the passport's skills (lib/demo/passport.ts) stay on the list once finished
  skills: [
    { skill: "Node.js", passed: 2, of: 3, status: "not_yet" },
    { skill: "SQL", passed: 1, of: 3, status: "not_yet" },
    { skill: "Testing", passed: 0, of: 3, status: "not_yet" },
    { skill: "Git", passed: 3, of: 3, status: "verified" },
    { skill: "HTML and CSS", passed: 3, of: 3, status: "verified" },
    { skill: "JavaScript", passed: 3, of: 3, status: "verified" },
    { skill: "React", passed: 3, of: 3, status: "practised" },
    { skill: "TypeScript", passed: 3, of: 3, status: "practised" },
  ],
  challenges: [
    { id: "sql-no-orders", title: "Find customers with no orders", skill: "SQL", kind: "sql_live", minutes: 5, best: { score: 55, passed: false } },
    { id: "test-flaky", title: "Explain why this test is flaky", skill: "Testing", kind: "explain_it", minutes: 5 },
    { id: "test-date", title: "Fix the failing date test", skill: "Testing", kind: "fix_bug", minutes: 4 },
    { id: "sql-top-products", title: "Top 3 products by sales", skill: "SQL", kind: "sql_live", minutes: 4 },
    { id: "node-missing-await", title: "Find the missing await", skill: "Node.js", kind: "fix_bug", minutes: 3, best: { score: 90, passed: true } },
    { id: "node-middleware", title: "Explain what this middleware does", skill: "Node.js", kind: "explain_it", minutes: 4, best: { score: 78, passed: true } },
    { id: "sql-orders-per-customer", title: "Count orders per customer", skill: "SQL", kind: "sql_live", minutes: 4, best: { score: 80, passed: true } },
  ],
};

const PASS_MARK = 70; // the proposed pass mark (spec: Practised = 3 passes at 70 %+), still to confirm

/** Aina's attempts, keyed by challenge — what each Result screen shows. */
export const demoResults: Record<string, ChallengeResult> = {
  // today's: passing it makes Node.js Practised and opens the Bookstore REST API project
  "node-reduce-total": {
    challengeId: "node-reduce-total",
    title: demoToday.title,
    skill: "Node.js",
    kind: "fix_bug",
    score: 100,
    passMark: PASS_MARK,
    passed: true,
    progress: { skill: "Node.js", passed: 3, of: 3 },
    nowPractised: true,
    checks: [
      { label: "Returns 0 for an empty basket", passed: true },
      { label: "Adds up three items correctly", passed: true },
      { label: "Returns a number, not text", passed: true },
    ],
    unlocked: { id: "bookstore", title: "Bookstore REST API (sample)" },
  },
  "sql-no-orders": {
    challengeId: "sql-no-orders",
    title: "Find customers with no orders",
    skill: "SQL",
    kind: "sql_live",
    score: 55,
    passMark: PASS_MARK,
    passed: false,
    progress: { skill: "SQL", passed: 1, of: 3 },
    nowPractised: false,
    checks: [
      { label: "Runs without errors", passed: true },
      { label: "Returns each customer’s name and email", passed: true },
      { label: "Finds all 3 customers with no orders", passed: false, detail: "Your query found 0." },
    ],
    feedback: { kind: "hint", text: "An inner JOIN leaves out customers who have no orders. Try a LEFT JOIN, then keep the rows where the order is missing." },
  },
  "node-missing-await": {
    challengeId: "node-missing-await",
    title: "Find the missing await",
    skill: "Node.js",
    kind: "fix_bug",
    score: 90,
    passMark: PASS_MARK,
    passed: true,
    progress: { skill: "Node.js", passed: 2, of: 3 },
    nowPractised: false,
    checks: [
      { label: "Waits for the user before replying", passed: true },
      { label: "Replies 404 when there is no user", passed: true },
      { label: "Passes database errors on", passed: false, detail: "The error is caught but never passed to next(err)." },
    ],
  },
  "node-middleware": {
    challengeId: "node-middleware",
    title: "Explain what this middleware does",
    skill: "Node.js",
    kind: "explain_it",
    score: 78,
    passMark: PASS_MARK,
    passed: true,
    progress: { skill: "Node.js", passed: 2, of: 3 },
    nowPractised: false,
    checks: [
      { label: "Says what it checks: the login token", passed: true },
      { label: "Explains what happens without a token", passed: true },
      { label: "Explains what next() does", passed: true },
      { label: "Names a risk, such as an expired token", passed: false },
    ],
    feedback: { kind: "ai", text: "Clear and correct about the token check and next(). To score higher, say what happens when the token has expired." },
  },
  "sql-orders-per-customer": {
    challengeId: "sql-orders-per-customer",
    title: "Count orders per customer",
    skill: "SQL",
    kind: "sql_live",
    score: 80,
    passMark: PASS_MARK,
    passed: true,
    progress: { skill: "SQL", passed: 1, of: 3 },
    nowPractised: false,
    checks: [
      { label: "Runs without errors", passed: true },
      { label: "One row per customer", passed: true },
      { label: "Counts each customer’s orders", passed: true },
      { label: "Includes customers with 0 orders", passed: false, detail: "Customers without orders are missing from your list." },
    ],
  },
};

// What each challenge's own page says before Aina starts it. Code is short and fictional; the
// answers live in Module 3's grader, never here.
const PAGES: Record<string, Pick<ChallengeDetail, "task" | "preview">> = {
  "node-reduce-total": {
    task: "total() should add up the prices in a basket, but it breaks on an empty one. Find the bug and fix it so all 3 tests pass.",
    preview: demoToday.preview ?? [],
  },
  "node-missing-await": {
    task: "This route replies before the user is loaded. Find what's missing and fix it.",
    preview: [
      "async function show(req, res) {",
      "  const user = db.find(req.id);",
      "  if (!user) {",
      "    return res.sendStatus(404);",
      "  }",
      "  res.json(user);",
      "}",
    ],
  },
  "node-middleware": {
    task: "Explain in your own words what this middleware does, and when it stops a request.",
    preview: [
      "function auth(req, res, next) {",
      "  const token = req.get('token');",
      "  if (!token) {",
      "    return res.sendStatus(401);",
      "  }",
      "  req.user = verify(token);",
      "  next();",
      "}",
    ],
  },
  "sql-no-orders": {
    task: "List every customer who has never placed an order, with their name and email.",
    preview: ["-- customers(id, name, email)", "-- orders(id, customer_id, total)", "SELECT name, email", "FROM customers"],
  },
  "sql-orders-per-customer": {
    task: "Count how many orders each customer has placed, most orders first.",
    preview: ["-- customers(id, name)", "-- orders(id, customer_id, total)", "SELECT c.name, COUNT(o.id)", "FROM customers c"],
  },
  "sql-top-products": {
    task: "Find the 3 products with the highest total sales.",
    preview: ["-- products(id, name)", "-- sales(product_id, qty, price)", "SELECT p.name", "FROM products p"],
  },
  "test-flaky": {
    task: "This test passes on some runs and fails on others. Explain why.",
    preview: [
      'it("shows a name", async () => {',
      "  render(<Profile id={7} />);",
      "  await sleep(300);",
      '  const name = getByText("Aina");',
      "  expect(name).toBeVisible();",
      "});",
    ],
  },
  "test-date": {
    task: "This test fails although formatDate() is right. Find the bug in the test and fix it.",
    preview: [
      'it("formats the date", () => {',
      "  let d = new Date(2026, 10, 3);",
      "  const s = formatDate(d);",
      '  expect(s).toBe("3 Oct 2026");',
      "});",
    ],
  },
};

const progressOf = (skill: string): SkillProgress =>
  demoChallenges.skills.find((s) => s.skill === skill) ?? { skill, passed: 0, of: demoChallenges.passesToPractise };

// today's challenge is a Fix the bug, not tried yet
const todayAsChallenge: Challenge = { id: demoToday.id, title: demoToday.title, skill: demoToday.skill, kind: "fix_bug", minutes: demoToday.minutes };

/** Each challenge's page, keyed by id. */
export const demoDetails: Record<string, ChallengeDetail> = Object.fromEntries(
  [todayAsChallenge, ...demoChallenges.challenges].map((c) => [c.id, { ...c, ...PAGES[c.id], progress: progressOf(c.skill) }]),
);
