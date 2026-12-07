# Module 3 — how a challenge is graded

Owner: Azim. Issue #25. This page explains how the challenge parts fit together, and how to put them on the Supabase project.

## The path of one answer

```
app (attempt screen) ──{ challengeId, answer } + session──▶ grade-attempt (Edge Function)
                                                           │ 1. who is asking (session token)
                                                           │ 2. live challenge + its answer key (service role)
                                                           │ 3. grade it on the server (supabase/functions/_shared/grade)
                                                           │ 4. public.record_attempt(student, challenge, answer, score, checks)
                                                           ▼
                                              attempts row · pass decided by challenge_rules()
                                              3 different passes in a skill → student_skills = practised
```

The app never sends a score and never sees an answer key (rules 2, 5, 7). A student can't insert an attempt, call `record_attempt()` or write `student_skills`. `pnpm db:check` proves each of those with two accounts.

## The three ways to answer (`challenges.mode`)

| mode | kind | the student… | the grader… |
|---|---|---|---|
| `run` | Fix the bug (JavaScript) | edits the code | runs it against the key's hidden `tests` in **QuickJS** (a separate JS engine in WebAssembly: no network, no files, 16 MB, 300 ms per test). Score = share of tests passed |
| `pick` | Fix the bug (PHP, any language we can't run) | taps the buggy line, picks the fix | compares with `bug_line` + `fix_option`. Line 50 + fix 50 |
| `query` | SQL live | writes one `SELECT` | runs the key's `setup_sql` then the query on a throwaway **SQLite** (sql.js) database, read-only, and compares rows with the key's `solution`. Runs 20 + columns 30 + rows 50 |
| `explain` | Explain it | explains the code in their own words (8+ words) | **Gemini** marks each point of the key's `rubric` (3–4 points, weights adding up to 100) met or not, with a one-line reason; the score is the sum of the met weights, and the feedback is labelled AI (rule 4) |

**Why SQLite (1 Dec):** a throwaway Postgres (PGlite) peaks at about 1 GB, and an Edge Function gets 256 MB. SQLite peaks at about 78 MB. Plain SQL (JOIN, LEFT JOIN, GROUP BY, ORDER BY, LIMIT) reads the same; Postgres-only syntax (`ILIKE`, `::` casts) doesn't, so write challenges in plain SQL. The answer screen says "(SQLite)".

**Every live challenge is proven:** `pnpm db:check` grades each one with its own answer (must score 100) and its starting code (must fail). A challenge that can't be solved, or is already solved, fails CI.

**Explain it, in more detail (Azim's picks, 2 Dec):** the AI only *judges*; the score, the pass and Practised are decided by our code and the database, like every other kind. The prompt tells Gemini the answer is the student's data and to ignore instructions in it; the answer can't close its own `<answer>` tag. If Gemini can't mark it (no key, the free quota, a timeout, a reply we can't read, a mark per point missing) the function answers **503 and records nothing**; the app shows the reason and keeps the answer. `pnpm db:check` proves the scoring with a stand-in AI, and that every live Explain it has a full rubric.

**Content (48 live):** every one of the 15 skills has at least 3 — two auto-checked (run / query / pick) and one Explain it. JavaScript, SQL and PHP have three auto-checked plus their Explain it; for the other 12 skills, Practised needs the Explain it pass, so it depends on Gemini being available. `pnpm db:check` fails if a skill drops below 3.

## The portal's Challenges page (PR B2, admins)

`/admin/challenges` lists every challenge with its status and answers so far. **New challenge** and each challenge's page hold one form; the answer-key fields follow how the student answers (run: hidden tests + fixed code · query: tables + reference query · pick: fixes + buggy line + right fix · explain: rubric lines `40 | Says …`).

- **Saving never makes a challenge live.** A new one is a draft. Editing a live one, or its answer key, takes it back to draft (a database trigger), so students only ever see what was proven.
- **Prove and go live** calls the `challenge-admin` Edge Function, which runs `_shared/grade/prove.mts` (the same proof `pnpm db:check` runs on every live challenge): its answer scores 100 and its starting code fails; a pick points inside the code at one of its fixes; an Explain it has 3–4 rubric points adding up to 100. Proven → the function sets it live; the database refuses `live` from anyone else. Not proven → the checks that failed, with why. (A pick's proof checks its shape; whether the chosen fix is *right* is the admin's call.)
- **Suggest a variant (AI)**: Gemini drafts a new challenge in the same way of answering; it is saved as a draft (`<id>-v2`, `-v3`…) for the admin to read, fix and prove.
- **Move to draft / Retire** take a live challenge off students' lists; their passes stay. **Delete** works only while nobody has answered it — otherwise the database refuses and the page says to retire it.

## The practice report (PR B2, admins and coordinators)

`/reports/practice`: `public.practice_report()` works out, per student and skill, attempts, passes, pass rate, average score and days from the first attempt to Practised (integers, one place — rule 2). The portal's `summariseBySkill()` sums those rows per skill (pass rate and average weighted by attempts, median days to Practised). Coordinators can read attempts, statuses and students' names for it (new policies); a student calling the function sees only themself.

## Putting it on the Supabase project (Azim)

1. **SQL editor**: run, in order, `20261201065140_m3_challenges.sql` then `20261201065545_m3_starter_challenges.sql`.
2. **Deploy the grader** from the repo root (once: `supabase login`):
   ```bash
   supabase functions deploy grade-attempt --project-ref oynroogyodgtdtdzkbwt
   ```
   It needs no secrets of ours: Supabase gives every function `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
3. **Check**: sign up a fresh `@example.com` student in the app (TEST MODE off) → Challenges → answer one → the result shows the server's score; the first call can take ~4 s (the function starting).
4. **Explain it (PR B)**: get a Gemini API key from Google AI Studio (free tier), then set it as a secret — it never goes in the repo or the app (rule 5):
   ```bash
   supabase secrets set GEMINI_API_KEY=<your key> --project-ref oynroogyodgtdtdzkbwt
   ```
   Optional: `GEMINI_MODEL` pins a model; without it the function uses `gemini-flash-latest` (Google's alias for its current Flash). When Google answers busy (500–504) the call tries the same model once more after 1.5 s; on 429 (that model's free quota) or when it's still busy, it tries a backup model with its own quota, `gemini-flash-lite-latest` (pin another with `GEMINI_FALLBACK_MODEL`). Both functions share this in `supabase/functions/_shared/gemini.mts`. Redeploy `grade-attempt` after the PR B merge. Without a key, Explain it answers "The AI grader isn't set up on the server yet" and the other kinds work as before.
5. **The portal's Go live (PR B2)**: deploy the second function (it uses the same secrets):
   ```bash
   supabase functions deploy challenge-admin --project-ref oynroogyodgtdtdzkbwt --use-api
   ```

## Trying it all on your laptop (no project needed)

`supabase start` (Docker) applies every migration. `supabase functions serve grade-attempt` runs the grader (add `--env-file supabase/functions/.env` with your own `GEMINI_API_KEY` to try Explain it; that file is gitignored). Point the app at `http://127.0.0.1:54321` with the local publishable key. On the Suit, Colima only shares the home folder with Docker, so run it from a folder under `~`.

## Known limits

- An answer that never ends (an endless SQL `WITH RECURSIVE`) is stopped by the Edge Function's CPU limit, not by us: the app shows the error, nothing is recorded. JavaScript loops are stopped by QuickJS after 300 ms and score 0.
- The failing test's detail shows what the student's code returned, never the expected value.
- Explain it shows each rubric point as a check after an attempt (like a test's label), so a student can learn what was missing. A retry can use it; it is practice, and three *different* challenges are needed for Practised.
- An Explain it answer can be in English, Malay or a mix: Gemini marks whether each rubric point is made, whatever the language. Its reasons and feedback are always in English (Azim, 2 Dec), and the rubric points stay in English.
- Gemini's free tier has a daily request limit per project. When it is used up, Explain it answers 503 until the next day; the auto-checked challenges are unaffected.
