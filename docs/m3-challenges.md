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

**Content (48 live):** every one of the 15 skills has at least 3 — two auto-checked (run / query / pick) and one Explain it — so each can reach Practised even when Gemini's quota is used up. `pnpm db:check` fails if a skill drops below 3.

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
   Optional: `GEMINI_MODEL` pins a model; without it the function uses `gemini-flash-latest` (Google's alias for its current Flash). Redeploy `grade-attempt` after the PR B merge. Without a key, Explain it answers "The AI grader isn't set up on the server yet" and the other kinds work as before.

## Trying it all on your laptop (no project needed)

`supabase start` (Docker) applies every migration. `supabase functions serve grade-attempt` runs the grader (add `--env-file supabase/functions/.env` with your own `GEMINI_API_KEY` to try Explain it; that file is gitignored). Point the app at `http://127.0.0.1:54321` with the local publishable key. On the Suit, Colima only shares the home folder with Docker, so run it from a folder under `~`.

## Known limits

- An answer that never ends (an endless SQL `WITH RECURSIVE`) is stopped by the Edge Function's CPU limit, not by us: the app shows the error, nothing is recorded. JavaScript loops are stopped by QuickJS after 300 ms and score 0.
- The failing test's detail shows what the student's code returned, never the expected value.
- Explain it shows each rubric point as a check after an attempt (like a test's label), so a student can learn what was missing. A retry can use it; it is practice, and three *different* challenges are needed for Practised.
- Gemini's free tier has a daily request limit per project. When it is used up, Explain it answers 503 until the next day; the auto-checked challenges are unaffected.
