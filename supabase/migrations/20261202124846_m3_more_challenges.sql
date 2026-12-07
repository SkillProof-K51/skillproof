-- Module 3 (Azim, #25 PR B): the challenges to 48 — at least 3 live per skill, so every one of the
-- 15 skills can reach Practised (3 different passes). Azim's mix (2 Dec): per skill, two
-- auto-checked (run for JavaScript, query for SQL, tap-the-line + pick-the-fix for the rest) and
-- one Explain it, graded by AI against its rubric. JavaScript, SQL and PHP already had three; they
-- get their Explain it here.
--
-- Drafted with Claude Code and checked by Azim (docs/ai-use-log.md). `pnpm db:check` proves every
-- auto-checked one (its answer scores 100, the starting code fails) and that every Explain it has
-- a rubric of 3–4 points adding up to 100. People and data are fictional (rule 12). Idempotent.

-- the skills these need (they exist on the live project; a fresh database gets them here first,
-- with the seed's names)
insert into public.skills (id, name) values
  ('html_css', 'HTML and CSS'), ('javascript', 'JavaScript'), ('typescript', 'TypeScript'), ('react', 'React'),
  ('nodejs', 'Node.js'), ('git', 'Git'), ('sql', 'SQL'), ('python', 'Python'), ('data_vis', 'Data visualisation'),
  ('testing', 'Testing'), ('php', 'PHP'), ('rest_api', 'REST APIs'), ('react_native', 'React Native'),
  ('excel', 'Excel'), ('test_automation', 'Test automation')
on conflict (id) do nothing;

-- ─── Fix the bug · tap the line, pick the fix ───────────────────────────────────────────────
insert into public.challenges (id, skill_id, kind, mode, language, title, task, code, options, minutes, status) values
-- HTML and CSS
('css-center-card', 'html_css', 'fix_bug', 'pick', 'css',
 'Centre the card',
 'The card should sit in the middle of the page, but it hugs the left edge. Tap the line with the bug, then pick the fix.',
$c$.page {
  display: flex;
  justify-content: left;
}
.card {
  width: 320px;
}$c$,
 $j$["justify-content: center;", "align-items: left;", "text-align: center;"]$j$, 2, 'live'),
('css-class-selector', 'html_css', 'fix_bug', 'pick', 'html',
 'The purple button that isn''t',
 'Every button with the class "primary" should be purple, but none of them change. Tap the line with the bug, then pick the fix.',
$c$<button class="primary">Save</button>
<button>Cancel</button>

<style>
  #primary {
    background: purple;
    color: white;
  }
</style>$c$,
 $j$[".primary {", "primary {", "button#primary {"]$j$, 2, 'live'),
-- TypeScript
('ts-optional-nickname', 'typescript', 'fix_bug', 'pick', 'typescript',
 'Object is possibly undefined',
 'greet() should work for a student with no nickname, but the build stops: "Object is possibly ''undefined''". Tap the line with the bug, then pick the fix.',
$c$type Student = { name: string; nickname?: string };

function greet(s: Student): string {
  return "Hi, " + s.nickname.toUpperCase();
}$c$,
 $j$["return \"Hi, \" + (s.nickname ?? s.name).toUpperCase();", "return \"Hi, \" + s.nickname!.toUpperCase();", "return \"Hi, \" + String(s.nickname).toUpperCase();"]$j$, 3, 'live'),
('ts-status-union', 'typescript', 'fix_bug', 'pick', 'typescript',
 'A typo reaches the database',
 'setStatus("javascript", "verifed") should be a compile error, but TypeScript accepts it. Tap the line with the bug, then pick the fix.',
$c$type Status = "not_yet" | "practised" | "verified";

function setStatus(skill: string, status: string) {
  save(skill, status);
}$c$,
 $j$["function setStatus(skill: string, status: Status) {", "function setStatus(skill: Status, status: string) {", "function setStatus(skill: string, status: any) {"]$j$, 2, 'live'),
-- React
('react-onclick-call', 'react', 'fix_bug', 'pick', 'jsx',
 'Deleted before anyone clicks',
 'The item is deleted as soon as the page shows, before anyone clicks Delete. Tap the line with the bug, then pick the fix.',
$c$function DeleteButton({ onDelete }) {
  return (
    <button onClick={onDelete()}>
      Delete
    </button>
  );
}$c$,
 $j$["<button onClick={onDelete}>", "<button onClick={() => onDelete}>", "<button onclick={onDelete()}>"]$j$, 2, 'live'),
('react-push-state', 'react', 'fix_bug', 'pick', 'jsx',
 'skills.map is not a function',
 'Clicking Add should put React in the list, but the page crashes with "skills.map is not a function". Tap the line with the bug, then pick the fix.',
$c$function Skills() {
  const [skills, setSkills] = useState(["HTML"]);
  const add = () => {
    setSkills(skills.push("React"));
  };
  return <SkillList skills={skills} onAdd={add} />;
}$c$,
 $j$["setSkills([...skills, \"React\"]);", "setSkills(skills.concat);", "skills = [...skills, \"React\"];"]$j$, 3, 'live'),
-- Node.js
('node-missing-await', 'nodejs', 'fix_bug', 'pick', 'javascript',
 'An empty student',
 'db.findStudent() returns a promise. The route should send the student''s details, but it sends {}. Tap the line with the bug, then pick the fix.',
$c$app.get("/students/:id", async (req, res) => {
  const student = db.findStudent(req.params.id);
  res.json(student);
});$c$,
 $j$["const student = await db.findStudent(req.params.id);", "const student = db.findStudent(await req.params.id);", "const student = async db.findStudent(req.params.id);"]$j$, 2, 'live'),
-- Git
('git-new-branch', 'git', 'fix_bug', 'pick', 'bash',
 'The branch that isn''t there',
 'You want a new branch for your feature, but line 2 fails: "pathspec ''feat/passport'' did not match". Tap the line with the bug, then pick the fix.',
$c$git pull origin main
git checkout feat/passport
git add .
git commit -m "Start the passport screen"$c$,
 $j$["git checkout -b feat/passport", "git branch --delete feat/passport", "git checkout main/feat/passport"]$j$, 2, 'live'),
('git-ignore-env', 'git', 'fix_bug', 'pick', 'gitignore',
 'The secrets file still shows up',
 'This .gitignore should keep .env.local out of the repo, but it still shows in git status. Tap the line with the bug, then pick the fix.',
$c$node_modules/
.expo/
.env.local/
dist/$c$,
 $j$[".env.local", ".env.local/*", "/.env.local/"]$j$, 2, 'live'),
-- Python
('py-range-first', 'python', 'fix_bug', 'pick', 'python',
 'The missing first name',
 'print_names(names) should print every name, but the first one is always missing. Tap the line with the bug, then pick the fix.',
$c$def print_names(names):
    for i in range(1, len(names)):
        print(names[i])$c$,
 $j$["for i in range(len(names)):", "for i in range(1, len(names) + 1):", "for i in range(0, len(names) - 1):"]$j$, 2, 'live'),
('py-total-sen', 'python', 'fix_bug', 'pick', 'python',
 'Adding prices from a form',
 'total_sen(["150", "250"]) should return 400, but it crashes: "unsupported operand type(s) for +: ''int'' and ''str''". Tap the line with the bug, then pick the fix.',
$c$def total_sen(prices):
    total = 0
    for p in prices:
        total = total + p
    return total$c$,
 $j$["total = total + int(p)", "total = str(total) + p", "total = total + len(p)"]$j$, 2, 'live'),
-- Data visualisation
('vis-pie-over-time', 'data_vis', 'fix_bug', 'pick', 'python',
 'Change over time, in a pie',
 'The chart should show how the class average changed over six weeks, but a pie can''t show change over time. Tap the line with the bug, then pick the fix.',
$c$import matplotlib.pyplot as plt

weeks = [1, 2, 3, 4, 5, 6]
average = [52, 58, 61, 66, 70, 74]

plt.pie(average, labels=weeks)
plt.title("Average score by week")
plt.show()$c$,
 $j$["plt.plot(weeks, average, marker=\"o\")", "plt.pie(weeks, labels=average)", "plt.scatter(average, weeks)"]$j$, 2, 'live'),
('vis-axis-zero', 'data_vis', 'fix_bug', 'pick', 'python',
 'A misleading bar chart',
 'This chart makes 72% look three times bigger than 68%. Tap the line with the bug, then pick the fix.',
$c$import matplotlib.pyplot as plt

plt.bar(["Web", "Data"], [72, 68])
plt.ylim(66, 74)
plt.ylabel("Ready (%)")
plt.show()$c$,
 $j$["plt.ylim(0, 100)", "plt.ylim(74, 66)", "plt.xlim(0, 100)"]$j$, 2, 'live'),
-- Testing
('test-empty-expect', 'testing', 'fix_bug', 'pick', 'javascript',
 'A test that can''t fail',
 'This test should check that percent(2, 3) rounds to 67, but it passes even when percent() is broken. Tap the line with the bug, then pick the fix.',
$c$test("2 of 3 rounds to 67", () => {
  const result = percent(2, 3);
  expect(result);
});$c$,
 $j$["expect(result).toBe(67);", "expect(67);", "expect(result).toBeDefined();"]$j$, 2, 'live'),
('test-boundary', 'testing', 'fix_bug', 'pick', 'javascript',
 'One test is wrong',
 'isReady(percent) is true at 70 or above. One of these tests is wrong, so it fails against correct code. Tap the line with the bug, then pick the fix.',
$c$test("ready at 90", () => expect(isReady(90)).toBe(true));
test("not ready at 10", () => expect(isReady(10)).toBe(false));
test("ready at 69", () => expect(isReady(69)).toBe(true));$c$,
 $j$["test(\"not ready at 69\", () => expect(isReady(69)).toBe(false));", "test(\"ready at 69\", () => expect(isReady(70)).toBe(false));", "test(\"ready at 69\", () => expect(isReady(69)).not.toBe(false));"]$j$, 2, 'live'),
-- REST APIs
('api-wrong-method', 'rest_api', 'fix_bug', 'pick', 'javascript',
 '405 Method Not Allowed',
 'This should create a new attempt on the server, but the server answers 405 Method Not Allowed. Tap the line with the bug, then pick the fix.',
$c$const res = await fetch("/api/attempts", {
  method: "GET",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ challengeId: "js-percent", answer }),
});$c$,
 $j$["method: \"POST\",", "method: \"DELETE\",", "method: \"HEAD\","]$j$, 2, 'live'),
('api-status-code', 'rest_api', 'fix_bug', 'pick', 'javascript',
 'Not found, but OK',
 'When the app asks for a challenge that doesn''t exist, it treats the answer as a success. Tap the line with the bug, then pick the fix.',
$c$app.get("/api/challenges/:id", async (req, res) => {
  const challenge = await findChallenge(req.params.id);
  if (!challenge) {
    return res.status(200).json({ error: "Not found" });
  }
  res.json(challenge);
});$c$,
 $j$["return res.status(404).json({ error: \"Not found\" });", "return res.status(201).json({ error: \"Not found\" });", "return res.json(challenge);"]$j$, 2, 'live'),
-- React Native
('rn-text-outside', 'react_native', 'fix_bug', 'pick', 'jsx',
 'Text strings must be rendered within <Text>',
 'The app crashes: "Text strings must be rendered within a <Text> component". Tap the line with the bug, then pick the fix.',
$c$function Score({ value }) {
  return (
    <View style={styles.card}>
      {value}%
    </View>
  );
}$c$,
 $j$["<Text>{value}%</Text>", "<View>{value}%</View>", "{String(value)}%"]$j$, 2, 'live'),
('rn-onclick', 'react_native', 'fix_bug', 'pick', 'jsx',
 'A button that does nothing',
 'Tapping "Share link" does nothing on the phone. Tap the line with the bug, then pick the fix.',
$c$function ShareButton({ onShare }) {
  return <Button title="Share link" onClick={onShare} />;
}$c$,
 $j$["return <Button title=\"Share link\" onPress={onShare} />;", "return <Button title=\"Share link\" onTap={onShare} />;", "return <Button title=\"Share link\" onClick={onShare()} />;"]$j$, 2, 'live'),
-- Excel
('excel-average', 'excel', 'fix_bug', 'pick', 'excel',
 'The class average is too big',
 'B7 should show the class average of the scores in B2:B6, but it shows 388. Tap the line with the bug, then pick the fix.',
$c$A1: Student    B1: Score
B2: 78
B3: 64
B4: 91
B5: 70
B6: 85
B7: =SUM(B2:B6)$c$,
 $j$["B7: =AVERAGE(B2:B6)", "B7: =SUM(B2:B6)/2", "B7: =AVERAGE(B1:B7)"]$j$, 2, 'live'),
('excel-absolute-ref', 'excel', 'fix_bug', 'pick', 'excel',
 '#DIV/0! when you fill down',
 'C2 divides each skill''s students by the total in B6. It works in C2, but filled down to C3 and C4 it shows #DIV/0!. Tap the line with the bug, then pick the fix.',
$c$A1: Skill    B1: Students    C1: Share
A2: HTML     B2: 12          C2: =B2/B6
A3: SQL      B3: 8           C3: (filled down from C2)
A4: React    B4: 5           C4: (filled down from C2)
A6: Total    B6: =SUM(B2:B4)$c$,
 $j$["C2: =B2/$B$6", "C2: =$B$2/B6", "C2: =B2/B7"]$j$, 3, 'live'),
-- Test automation
('auto-missing-await', 'test_automation', 'fix_bug', 'pick', 'javascript',
 'Sometimes it fails',
 'This Playwright test sometimes checks the page before the log-in has finished, and fails. Tap the line with the bug, then pick the fix.',
$c$test("a student logs in", async ({ page }) => {
  await page.goto("/log-in");
  await page.fill("#email", "aina@example.com");
  await page.fill("#password", "test-password");
  page.click("text=Log in");
  await expect(page.getByText("Today's challenge")).toBeVisible();
});$c$,
 $j$["await page.click(\"text=Log in\");", "page.click(\"text=Log in\").then();", "await page.fill(\"text=Log in\");"]$j$, 3, 'live'),
('auto-brittle-selector', 'test_automation', 'fix_bug', 'pick', 'javascript',
 'Broken by a colour change',
 'This test broke when a designer renamed the button''s colour class, though the button still works. Tap the line with the bug, then pick the fix.',
$c$test("shares the passport", async ({ page }) => {
  await page.goto("/passport");
  await page.click(".btn-purple-lg");
  await expect(page.getByText("Link copied")).toBeVisible();
});$c$,
 $j$["await page.getByRole(\"button\", { name: \"Share link\" }).click();", "await page.click(\"button:nth-child(3)\");", "await page.click(\"div > div > button\");"]$j$, 3, 'live')
on conflict (id) do nothing;

insert into public.challenge_keys (challenge_id, bug_line, fix_option, hint) values
('css-center-card', 3, 0, 'justify-content places items along the row; left isn''t one of its values, center is.'),
('css-class-selector', 5, 0, '# selects an id. The buttons have a class, and a class selector starts with a dot.'),
('ts-optional-nickname', 4, 0, 'nickname can be missing (the ?). Fall back to the name with ?? rather than telling TypeScript to look away with !.'),
('ts-status-union', 3, 0, 'A plain string accepts any text. The Status type lists the only three allowed.'),
('react-onclick-call', 3, 0, 'onDelete() calls the function while drawing the page. Pass the function itself and React calls it on click.'),
('react-push-state', 4, 0, 'push() changes the array and returns its new length, a number. Give setSkills a new array instead.'),
('node-missing-await', 2, 0, 'Without await, student is a pending promise, which turns into {} as JSON.'),
('git-new-branch', 2, 0, 'checkout switches to a branch that exists. -b makes it first.'),
('git-ignore-env', 3, 0, 'A trailing slash only matches a folder, and .env.local is a file.'),
('py-range-first', 2, 0, 'range(1, …) starts at index 1, and the first name is at index 0.'),
('py-total-sen', 4, 0, 'The prices arrive as text. Turn each one into a number before adding.'),
('vis-pie-over-time', 6, 0, 'A pie shows parts of a whole. Change over time is a line.'),
('vis-axis-zero', 4, 0, 'Bars compare lengths, so the axis has to start at zero.'),
('test-empty-expect', 3, 0, 'expect(result) on its own checks nothing. Say what result should be.'),
('test-boundary', 3, 0, 'At 69 a student isn''t Ready yet, so the test should expect false.'),
('api-wrong-method', 2, 0, 'GET reads. Creating something is a POST (and a GET can''t carry a body).'),
('api-status-code', 4, 0, 'The status code tells the app what happened. Not found is 404.'),
('rn-text-outside', 4, 0, 'In React Native every piece of text sits inside a <Text>.'),
('rn-onclick', 2, 0, 'Phones don''t click. React Native buttons use onPress.'),
('excel-average', 7, 0, 'SUM adds the scores up. The average is AVERAGE.'),
('excel-absolute-ref', 2, 0, 'B6 moves to B7, B8… as you fill down. $B$6 stays put.'),
('auto-missing-await', 5, 0, 'Without await, the test moves on before the click (and the log-in) has finished.'),
('auto-brittle-selector', 3, 0, 'Find the button the way a person does — by its role and name — not by a colour class.')
on conflict (challenge_id) do nothing;

-- ─── Fix the bug · run against hidden tests (Node.js) ────────────────────────────────────────
insert into public.challenges (id, skill_id, kind, mode, language, title, task, code, minutes, status) values
('node-query-page', 'nodejs', 'fix_bug', 'run', 'javascript',
 'Read the page number',
 'pageFromQuery(query) gets a request''s ?page= value. It should return a whole page number, 1 or more, and 1 when page is missing or isn''t a number. It returns text instead. Fix it.',
$c$function pageFromQuery(query) {
  const page = query.page || 1;
  return page;
}$c$, 4, 'live')
on conflict (id) do nothing;

insert into public.challenge_keys (challenge_id, tests, solution, hint) values
('node-query-page',
 $j$[{"label": "?page=2 is page 2", "expr": "pageFromQuery({page: '2'})", "expect": 2},
     {"label": "No page is page 1", "expr": "pageFromQuery({})", "expect": 1},
     {"label": "?page=abc is page 1", "expr": "pageFromQuery({page: 'abc'})", "expect": 1},
     {"label": "?page=0 is page 1", "expr": "pageFromQuery({page: '0'})", "expect": 1},
     {"label": "?page=3.7 is page 3", "expr": "pageFromQuery({page: '3.7'})", "expect": 3}]$j$,
$c$function pageFromQuery(query) {
  const page = Number.parseInt(query.page, 10);
  return Number.isInteger(page) && page >= 1 ? page : 1;
}$c$,
 'Everything in a query string is text. Turn it into a whole number, then check it is 1 or more.')
on conflict (challenge_id) do nothing;

-- ─── Explain it · graded by AI against the rubric ────────────────────────────────────────────
insert into public.challenges (id, skill_id, kind, mode, language, title, task, code, minutes, status) values
('html-explain-semantic', 'html_css', 'explain_it', 'explain', 'html',
 'Why not just <div>s?',
 'Explain why this page uses <nav>, <main> and <button> instead of plain <div>s. Who does it help, and how?',
$c$<nav>
  <a href="/challenges">Challenges</a>
  <a href="/passport">Passport</a>
</nav>
<main>
  <h1>Your passport</h1>
  <button type="button">Share link</button>
</main>$c$, 4, 'live'),
('js-explain-var-loop', 'javascript', 'explain_it', 'explain', 'javascript',
 'What does it print?',
 'Explain what this code prints, and why. What one-word change makes it print [0, 1, 2]?',
$c$const getters = [];
for (var i = 0; i < 3; i++) {
  getters.push(() => i);
}
console.log(getters.map((get) => get()));$c$, 4, 'live'),
('ts-explain-types', 'typescript', 'explain_it', 'explain', 'typescript',
 'What does the type catch?',
 'Explain what TypeScript does with the last line, and why that is better than what plain JavaScript would do.',
$c$function percent(done: number, total: number): number {
  if (total === 0) return 0;
  return Math.round((done / total) * 100);
}

percent("2", 3);$c$, 3, 'live'),
('react-explain-effect', 'react', 'explain_it', 'explain', 'jsx',
 'When does the effect run?',
 'Explain when this effect runs and what the empty [] does. What would go wrong without it?',
$c$function Profile({ id }) {
  const [user, setUser] = useState(null);
  useEffect(() => {
    fetchUser(id).then(setUser);
  }, []);
  return <p>{user?.name}</p>;
}$c$, 5, 'live'),
('node-explain-middleware', 'nodejs', 'explain_it', 'explain', 'javascript',
 'What does this middleware do?',
 'Explain what this middleware does for every request, and what would happen if next() were left out.',
$c$function logRequests(req, res, next) {
  const started = Date.now();
  res.on("finish", () => {
    console.log(req.method, req.url, res.statusCode, Date.now() - started + "ms");
  });
  next();
}

app.use(logRequests);$c$, 4, 'live'),
('git-explain-conflict', 'git', 'explain_it', 'explain', 'javascript',
 'What are these arrows?',
 'You merged a branch and this appeared in a file. Explain what it means and how you would fix it.',
$c$<<<<<<< HEAD
const PASS_MARK = 70;
=======
const PASS_MARK = 60;
>>>>>>> feat/easier-pass$c$, 4, 'live'),
('sql-explain-left-join', 'sql', 'explain_it', 'explain', 'sql',
 'JOIN or LEFT JOIN?',
 'Explain how the results of query A and query B differ, and what B shows for a customer with no orders.',
$c$-- A
select c.name, o.id
from customers c
join orders o on o.customer_id = c.id;

-- B
select c.name, o.id
from customers c
left join orders o on o.customer_id = c.id;$c$, 4, 'live'),
('py-explain-dict-get', 'python', 'explain_it', 'explain', 'python',
 'Why .get()?',
 'Explain what grade_of("Aina") and grade_of("Zara") return, and why the function uses .get() instead of grades[name].',
$c$grades = {"Aina": 82, "Hafiz": 67}

def grade_of(name):
    return grades.get(name, "no grade yet")$c$, 3, 'live'),
('vis-explain-chart-choice', 'data_vis', 'explain_it', 'explain', 'text',
 'Pick the chart',
 'A coordinator wants to compare how many students are Verified in each of 15 skills. Which chart would you use, and why? Say what would make it easy to read.',
'', 4, 'live'),
('test-explain-flaky', 'testing', 'explain_it', 'explain', 'javascript',
 'Why is this test flaky?',
 'This test passes on your laptop but sometimes fails in CI. Explain why, and how you would make it reliable.',
$c$test("saves the attempt", async () => {
  submitAttempt("js-percent", answer);
  await sleep(500);
  const attempts = await getAttempts();
  expect(attempts).toHaveLength(1);
});$c$, 5, 'live'),
('php-explain-injection', 'php', 'explain_it', 'explain', 'php',
 'A dangerous log-in',
 'Explain why this query is dangerous, and how a prepared statement fixes it.',
$c$<?php
$email = $_POST['email'];
$sql = "SELECT * FROM users WHERE email = '$email'";
$result = $db->query($sql);$c$, 5, 'live'),
('api-explain-put-patch', 'rest_api', 'explain_it', 'explain', 'http',
 'PUT or PATCH?',
 'Explain what each request does to student 42, and why the second one is safer for changing just the year.',
$c$PUT /api/students/42
{ "name": "Aina Sofea", "year": 3 }

PATCH /api/students/42
{ "year": 3 }$c$, 4, 'live'),
('rn-explain-flatlist', 'react_native', 'explain_it', 'explain', 'jsx',
 'Why FlatList?',
 'Explain why this screen uses a FlatList instead of mapping all 500 challenges inside a ScrollView.',
$c$<FlatList
  data={challenges}
  keyExtractor={(c) => c.id}
  renderItem={({ item }) => <ChallengeRow challenge={item} />}
/>$c$, 4, 'live'),
('excel-explain-vlookup', 'excel', 'explain_it', 'explain', 'excel',
 'Read the VLOOKUP',
 'Explain what the formula in D2 does, and what the FALSE at the end means.',
$c$Sheet "Grades":  A = Matric, B = Name, C = Score
D2: =VLOOKUP(A2, Grades!A:C, 3, FALSE)$c$, 4, 'live'),
('auto-explain-pyramid', 'test_automation', 'explain_it', 'explain', 'text',
 'A 40-minute test run',
 'Your team has 200 end-to-end UI tests, 10 unit tests, and every run takes 40 minutes. Explain what is wrong with that, and what you would change.',
'', 5, 'live')
on conflict (id) do nothing;

insert into public.challenge_keys (challenge_id, rubric, hint) values
('html-explain-semantic', $j$[
  {"point": "Says these tags tell the browser and assistive tech what each part is (meaning, not just looks)", "weight": 40},
  {"point": "Says a screen-reader user can jump to the navigation or main content, or hears that it is a button", "weight": 30},
  {"point": "Says a <button> works with the keyboard (focus, Enter or Space) without extra code, unlike a <div>", "weight": 30}]$j$,
 'Think about someone who can''t see the page, or who uses only a keyboard.'),
('js-explain-var-loop', $j$[
  {"point": "Says it prints [3, 3, 3]", "weight": 30},
  {"point": "Explains that var gives one shared i for the whole loop, and every function reads it after the loop ends (when it is 3)", "weight": 40},
  {"point": "Says changing var to let gives each turn of the loop its own i, so it prints [0, 1, 2]", "weight": 30}]$j$,
 'When do the little functions actually run, and which i do they all see?'),
('ts-explain-types', $j$[
  {"point": "Says TypeScript reports an error on the last line before the code runs (in the editor or at build time)", "weight": 40},
  {"point": "Says the reason: \"2\" is a string and done must be a number", "weight": 30},
  {"point": "Says plain JavaScript would run it anyway and quietly give a result, so the bug would only show later", "weight": 30}]$j$,
 'Compare when each one notices the mistake.'),
('react-explain-effect', $j$[
  {"point": "Says the effect runs after the component first appears (once, on mount)", "weight": 30},
  {"point": "Says the empty [] means no dependencies, so it doesn't run again on later renders", "weight": 30},
  {"point": "Says without [] it runs after every render, and setUser causes a render, so it fetches in an endless loop", "weight": 25},
  {"point": "Notices that when id changes it won't fetch again, so id belongs in the array", "weight": 15}]$j$,
 'What causes a render here, and what does an effect do after each one?'),
('node-explain-middleware', $j$[
  {"point": "Says it logs each request's method, URL, status code and how long it took", "weight": 35},
  {"point": "Says the time runs from when the request arrives until the response is finished (the finish event)", "weight": 25},
  {"point": "Says next() passes the request on to the next middleware or the route", "weight": 20},
  {"point": "Says without next() the request would hang and never reach the route", "weight": 20}]$j$,
 'Follow one request from arriving to the response being sent.'),
('git-explain-conflict', $j$[
  {"point": "Says it is a merge conflict: both branches changed the same line in different ways", "weight": 35},
  {"point": "Says the top part is the current branch (HEAD) and the bottom part is the branch being merged (feat/easier-pass)", "weight": 25},
  {"point": "Says to fix it you keep or write the right line and delete the <<<<<<<, ======= and >>>>>>> markers", "weight": 25},
  {"point": "Says to then git add the file and commit (or continue the merge)", "weight": 15}]$j$,
 'Git couldn''t choose between two versions. Which is which, and who decides?'),
('sql-explain-left-join', $j$[
  {"point": "Says A (JOIN) returns only customers who have at least one order", "weight": 35},
  {"point": "Says B (LEFT JOIN) returns every customer, including those with no orders", "weight": 35},
  {"point": "Says for a customer with no orders, B shows them once with null (empty) for o.id", "weight": 30}]$j$,
 'Picture a customer who never ordered. Which query still lists them?'),
('py-explain-dict-get', $j$[
  {"point": "Says grade_of(\"Aina\") returns 82", "weight": 25},
  {"point": "Says grade_of(\"Zara\") returns \"no grade yet\"", "weight": 25},
  {"point": "Says .get() returns the default for a missing name, while grades[name] would raise a KeyError (crash)", "weight": 50}]$j$,
 'What happens when the name isn''t in the dictionary?'),
('vis-explain-chart-choice', $j$[
  {"point": "Picks a bar chart (vertical or horizontal) to compare the skills", "weight": 35},
  {"point": "Sorts the bars by value so the biggest and smallest stand out", "weight": 25},
  {"point": "Starts the axis at zero and labels it (number of students)", "weight": 20},
  {"point": "Says why not a pie (15 slices are hard to compare) or a line (it isn't change over time)", "weight": 20}]$j$,
 'Which shape makes 15 numbers easy to compare at a glance?'),
('test-explain-flaky', $j$[
  {"point": "Says the test waits a fixed 500 ms instead of waiting for the save to finish", "weight": 35},
  {"point": "Says on a slower machine (like CI) the save can take longer, so the check runs too early", "weight": 30},
  {"point": "Says to await submitAttempt(...) (or wait for its result) instead of sleeping", "weight": 35}]$j$,
 'What is the test really waiting for, and is 500 ms always enough?'),
('php-explain-injection', $j$[
  {"point": "Says what the user types goes straight into the SQL text", "weight": 25},
  {"point": "Says an attacker can type SQL (e.g. ' OR '1'='1) and change the query: SQL injection", "weight": 35},
  {"point": "Says a prepared statement sends the query with a placeholder (?) and the value separately, so the input is never run as SQL", "weight": 40}]$j$,
 'What if someone types a quote mark into the email box?'),
('api-explain-put-patch', $j$[
  {"point": "Says PUT replaces the whole student record with what is sent", "weight": 35},
  {"point": "Says fields left out of a PUT (like programme or aim) can be cleared or reset", "weight": 25},
  {"point": "Says PATCH changes only the fields sent (the year) and leaves the rest", "weight": 40}]$j$,
 'What happens to the fields each request doesn''t mention?'),
('rn-explain-flatlist', $j$[
  {"point": "Says a FlatList only draws the rows near the screen (it is virtualised), not all 500", "weight": 40},
  {"point": "Says that uses less memory and makes the screen open and scroll faster on a phone", "weight": 30},
  {"point": "Says keyExtractor gives each row a stable key so React can keep and update the right row", "weight": 30}]$j$,
 'How many of the 500 rows can the student actually see at once?'),
('excel-explain-vlookup', $j$[
  {"point": "Says it looks for A2's matric number in the first column of the Grades sheet", "weight": 30},
  {"point": "Says it returns the value from the third column, the score", "weight": 30},
  {"point": "Says FALSE means an exact match only, and it shows #N/A when the matric isn't there", "weight": 40}]$j$,
 'Read it left to right: what to find, where, which column back, how exact.'),
('auto-explain-pyramid', $j$[
  {"point": "Says end-to-end UI tests are slow and break easily (flaky) compared with unit tests", "weight": 30},
  {"point": "Describes the test pyramid: many fast unit tests, fewer integration tests, fewest end-to-end", "weight": 40},
  {"point": "Says to move logic checks down into unit tests and keep end-to-end tests for a few key user journeys", "weight": 30}]$j$,
 'Which tests are fast and which are slow, and how many of each should there be?')
on conflict (challenge_id) do nothing;
