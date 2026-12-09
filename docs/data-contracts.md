# Data contracts: the shared core

The tables every module builds on, who reads and writes each one, and how your module's tables
plug in. The schema is `supabase/migrations/20261027083000_shared_core.sql` and
`20261027201000_portal_accounts.sql` (the portal's accounts: [`portal.md`](portal.md)); the demo
catalogue is `supabase/seed.sql`. Changing a table here = a new migration in a PR its owner approves (rule 6).

## The tables

| Table | Holds | Reads | Writes | Owner |
|---|---|---|---|---|
| `profiles` | one row per account: `role` (student · company · mentor · coordinator · admin), `status` (active · pending · rejected), `full_name`, `email` | the user (own row), admin; a company its mentors' | made at sign-up; the user edits `full_name`; role and status only by an active admin (a role only between coordinator and admin) | shared core |
| `student_profiles` | a student's `job_role_id`, `programme_id`, `year`, `aim`, `used_skill_ids` | the student (own row), admin | made at sign-up from onboarding's answers, `aim` included (`20261201064630_aim_at_sign_up.sql`; an unknown aim is dropped); the student edits role, programme, year, aim | **M2** from now |
| `programmes` | study programmes (placeholders until the faculty's list) | everyone, signed in or not | admin | shared core |
| `skills` | the skill catalogue; ids are short codes (`javascript`, `html_css`) | everyone | admin | **M1** from now |
| `job_roles` | roles a student works towards (`web`, `data`, `mobile`, `qa`) | everyone | admin | **M1** from now |
| `job_role_skills` | a role's roadmap: `position` (order) and `weight` (integer 1–100) | everyone | admin | **M1** from now |
| `courses` | the faculty's courses: `code` (capitals and digits, `BITM2113`) and `name` | anyone signed in (not visitors) | admin, or an active coordinator | **M1** |
| `course_skills` | which skills a course teaches, one row per course and skill; the curriculum gap report reads it | anyone signed in | admin, or an active coordinator: add or remove a row, never edit one | **M1** |
| `student_skills` | per student per skill: `not_yet → practised → verified`. **No row = not yet** | the student (own rows), admin | **only** M3's `record_attempt()` (practised) and M4's function (verified, still to build). The app never writes here | shared core |
| `companies` | a company account's name, SSM no., website, document path, **join code** | the company, its mentors, admin | made at sign-up; the company edits its details and draws a new code (sets it to null); the database draws every code | shared core |
| `mentors` | a mentor and the company they joined (`company_id`), job title | the mentor, their company, admin | made at sign-up with an approved company's code; the mentor edits the title; the company (or an admin) removes them | shared core |
| `coordinators` | a coordinator's faculty | the coordinator, admin | made at sign-up; the coordinator edits it | shared core |
| `micro_projects` | mentor-authored projects, required skills, and publication status | students: open projects; a mentor: own projects; a company: projects of its own mentors; admin | owning mentor creates and manages | **M4 draft** |
| `micro_project_skills` | the skills a micro-project needs | anyone who can see the project | its mentor | **M4 draft** |
| `applications` | a student's application to a project and its status | student: own applications; mentor and company: applications to their projects; admin | student applies when eligible; owning mentor decides status | **M4 draft** |
| `challenges` | a challenge: skill, kind (`fix_bug` · `sql_live` · `explain_it`), `mode` (how it's answered: `run` · `pick` · `query` · `explain`), task, code shown, fixes to pick from, `status` (draft · live · retired) | students: live ones; admin: all | admin (the portal page in M3 PR B) | **M3** |
| `challenge_keys` | each challenge's answer key: hidden tests, the tables + reference query, the buggy line + right fix, the Explain it `rubric` (3–4 points, weights adding up to 100), the hint | admin and the grader (service role) only — **never a student** | admin | **M3** |
| `attempts` | every graded answer: student, challenge, skill, answer, `score` 0–100, `passed`, the checks and hint shown | the student (own), admin | **only** `public.record_attempt()`, called by the `grade-attempt` Edge Function with the service role. The app never sends a score | **M3** |
| `evidence_items` | what proves a skill: a passed challenge (`challenge_id`, best `score`) or a rated project (`project_id`, `title`, `rating` of `out_of`, `link`) | the student (own), admin | **only** M3's `record_attempt()` (one row per passed challenge) and M4's Verified function (one row per rated project, still to build). The app never writes here | **M5** |
| `skill_visibility` | a student's choice to hide or show a skill on the public passport. **No row = shown** | the student (own), admin | the student (add / change / remove own) | **M5** |
| `share_links` | a student's public link: `slug` (drawn by the database: name + 6 random characters) and `is_public` | the student (own), admin. Visitors read a public passport only through `public_passport(slug)` | the student makes, switches and deletes own; `renew_share_link()` swaps the slug | **M5** |

"Everyone" includes signed-out visitors: onboarding shows roles and roadmaps before sign-up.

## Rules the database enforces

- **Sign-up** makes the `profiles` row and the role's own row from what the app or portal sends — student: `job_role_id`, `programme_id`, `year`, `used_skill_ids` · company: `company_name`, `ssm_no`, `website` · mentor: `join_code`, `job_title` · coordinator: `faculty`. Unknown values are dropped. Sign-up can't choose admin. Companies and coordinators start `pending` until an admin approves them; a mentor is active at once, but only with an approved company's join code.
- **Company documents** live in the private `company-documents` bucket, in the company's own folder; only it and admins read them.
- **Skill status only moves forward**, and `verified` only after `practised`. The timestamps (`practised_at`, `verified_at`) are set by the database, not by the writer.
- **A skill a student holds can't be deleted**, nor one a micro-project needs, a challenge is written for, or an attempt or passport evidence points at (all `on delete restrict`). M1's Skills page says which, in words, and shows the database's refusal if the admin tries anyway.
- **A skill on a roadmap** can be deleted by the database (`job_role_skills` cascades), which would leave the role's weights short of 100, so the **portal keeps it** until it is taken off (Roles & weights). A role a student aims at is kept the same way: the database would only set their `job_role_id` to null.
- **A roadmap saves only when its weights add up to exactly 100** (`apps/web/src/lib/role-weights.ts`, the one place; each weight a whole number 1–100). The database holds the 1–100 range and each skill once per role, not the total: the Roles page checks it, and `pnpm db:check` fails if a seeded role stops adding up.
- **Course maps** (M1, `20261202163658_m1_course_map.sql`): a map row goes with its course and with its skill, so — unlike a skill a student holds or a project needs — **a skill a course teaches can be deleted**; it just leaves the map. A corrected course code reaches its map. A coordinator who is still `pending` can't write (`private.is_coordinator()` is `is_admin()`'s twin). The four demo courses in `seed.sql` hold only the skills their outlines name; the unconfirmed ones are left out of the gap report on purpose.
- **M4 draft:** a project is owned by its mentor; its company can read projects and application counts through the mentor's company link. A student reads open projects and applies only after practising every required skill. The student owns the application; only its mentor can decide it. See the unapplied draft migration `20261126115900_m4_projects.sql`.
- **M3:** a pass is a score ≥ `challenge_rules().pass_mark` (70); a skill becomes `practised` after `passes_to_practise` (3) **different** live challenges in it are passed — repeats count once (`skill_passes()`). A challenge with attempts can't be deleted: retire it (`status = 'retired'`); students keep their passes.
- **M3 portal:** an admin adds, edits, retires and deletes challenges, but only the `challenge-admin` function (service role) sets `live`, after proving it; editing a live challenge or its key takes it back to `draft`. A challenge with attempts can't be deleted (retire it). Coordinators read `attempts`, `student_skills` and students' `profiles` for the practice report (`practice_report()`).
- **M5:** `passport_skills(student)` is the one place a passport's skills and evidence are summed up (Practised and Verified only; `passed` = different challenges passed, `best` = best score, `projects` = rated projects). The app reads it for the student; `public_passport(slug)` reads it for a visitor and returns only a **public** link's **shown** skills, the name and the target role — never an id or email. A new skill is shown until the student hides it.
- **M5 skill shortage:** `skill_supply()` gives an active admin or coordinator, per role × roadmap skill, the job-ad weight, the students aiming at the role (`student_profiles.job_role_id`) and how many are Verified / Practised — counts only, no student rows (it refuses everyone else). The score is worked out in one place, `apps/web/src/lib/shortage.ts`: shortage = weight × the share not Verified; a role's gap = the sum.
- **M4 → M5 (Fiona):** when your function makes a skill Verified, also insert its evidence: `insert into public.evidence_items (student_id, skill_id, source, project_id, title, rating, out_of, link) values (…, 'project', …)` — `rating` between 1 and `out_of` (≤ 10), `link` an `https://` address or null. The passport and the public page show it with no other change.
- Deleting an account deletes its rows everywhere.

## Plugging your module in

- **Point at a student** with `references public.student_profiles (id) on delete cascade`, at any user with `public.profiles (id)`, at a skill with `references public.skills (id)`. Your owner column is still `owner_id … references auth.users (id)` when the row belongs to whoever made it.
- **Admin-only writes** in a policy: `with check ((select private.is_admin()))`; admin or coordinator: `with check ((select private.is_admin()) or (select private.is_coordinator()))`.
- **Writing a skill status** (M3, M4): a `security definer` function in the `private` schema that checks the evidence (3 passes ≥ 70 %, or a mentor rating ≥ 3) and then inserts or updates `student_skills`. Ask Azim before you write it. M3's is `public.record_attempt()` instead: its caller is an Edge Function using the service role over the API, which only reaches `public`, so it is a plain (invoker) function executable by `service_role` alone.
- **Mobile reads** go in `lib/<area>.ts`: TEST MODE first (`isTestMode` → demo data), else `supabase().from(…)`. Screens load them with `useLoad(getSomething)` (`lib/useLoad.ts`), which gives `data`, `error` and `reload`; examples: `getTargetRoles()` in `lib/auth.ts`, the onboarding screen.
- **Test your table**: add your two-account checks to `scripts/db-check.mjs` (copy a block there) and run `pnpm db:check`. It runs every migration on a throwaway Postgres on your laptop, then the checks, with no Supabase account. CI runs it on every PR.

## Run the app on real data

Real data needs `EXPO_PUBLIC_TEST_MODE=0` and the Supabase URL + publishable key in `apps/mobile/.env` (Azim shares them; they're safe in the app, rule 5). Sign up through onboarding with any email. TEST MODE stays the default for building screens on demo data.
