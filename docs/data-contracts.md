# Data contracts: the shared core

The tables every module builds on, who reads and writes each one, and how your module's tables
plug in. The schema is `supabase/migrations/20261027083000_shared_core.sql` and
`20261027201000_portal_accounts.sql` (the portal's accounts: [`portal.md`](portal.md)); the demo
catalogue is `supabase/seed.sql`. Changing a table here = a new migration in a PR its owner approves (rule 6).

## The tables

| Table | Holds | Reads | Writes | Owner |
|---|---|---|---|---|
| `profiles` | one row per account: `role` (student · company · mentor · coordinator · admin), `status` (active · pending · rejected), `full_name`, `email` | the user (own row), admin; a company its mentors' | made at sign-up; the user edits `full_name`; role and status only by an active admin (a role only between coordinator and admin) | shared core |
| `student_profiles` | a student's `job_role_id`, `programme_id`, `year`, `aim`, `used_skill_ids` | the student (own row), admin | made at sign-up from onboarding's answers, `aim` included (`20261201064630_aim_at_sign_up.sql`; an unknown aim is dropped); the student edits role, programme, year, aim and used skills | **M2** from now |
| `programmes` | study programmes (placeholders until the faculty's list) | everyone, signed in or not | admin | shared core |
| `skills` | the skill catalogue; ids are short codes (`javascript`, `html_css`) | everyone | admin | **M1** from now |
| `job_roles` | roles a student works towards (`web`, `data`, `mobile`, `qa`) | everyone | admin | **M1** from now |
| `job_role_skills` | a role's roadmap: `position` (order) and `weight` (integer 1–100) | everyone | admin | **M1** from now |
| `student_skills` | per student per skill: `not_yet → practised → verified`. **No row = not yet** | the student (own rows), admin | **only** M3's `record_attempt()` (practised) and M4's `submit_micro_project_rating` (verified). The app never writes here | shared core |
| `companies` | a company account's name, SSM no., website, document path, **join code** | the company, its mentors, admin | made at sign-up; the company edits its details and draws a new code (sets it to null); the database draws every code | shared core |
| `mentors` | a mentor and the company they joined (`company_id`), job title | the mentor, their company, admin | made at sign-up with an approved company's code; the mentor edits the title; the company (or an admin) removes them | shared core |
| `coordinators` | a coordinator's faculty | the coordinator, admin | made at sign-up; the coordinator edits it | shared core |
| `micro_projects` | mentor-authored projects, required skills, and publication status | students: open projects; a mentor: own projects; a company: projects of its own mentors; admin | owning mentor creates and manages | **M4** |
| `micro_project_skills` | the skills a micro-project needs | anyone who can see the project | its mentor | **M4** |
| `saved_matches` | a student-owned bookmark for an open micro-project | the student (own rows) | the student adds or removes their own rows | **M2** |
| `applications` | a student's application to a project and its status | student: own applications; mentor and company: applications to their projects; admin | student applies when eligible; owning mentor decides status | **M4** |
| `deliverables` | a student's link and reflection for an accepted application; up to two attempts | student: own hand-ins; owning mentor: hand-ins for review; admin | the student submits the first hand-in and one resubmission after a rating below 3 | **M4** |
| `ratings` | the mentor's five rubric scores, integer verification score and comment for one hand-in | student who submitted it; owning mentor; admin | only the owning mentor through `submit_micro_project_rating`; the function calculates the score and may write `verified` | **M4** |
| `challenges` | a challenge: skill, kind (`fix_bug` · `sql_live` · `explain_it`), `mode` (how it's answered: `run` · `pick` · `query` · `explain`), task, code shown, fixes to pick from, `status` (draft · live · retired) | students: live ones; admin: all | admin (the portal page in M3 PR B) | **M3** |
| `challenge_keys` | each challenge's answer key: hidden tests, the tables + reference query, the buggy line + right fix, the Explain it `rubric` (3–4 points, weights adding up to 100), the hint | admin and the grader (service role) only — **never a student** | admin | **M3** |
| `attempts` | every graded answer: student, challenge, skill, answer, `score` 0–100, `passed`, the checks and hint shown | the student (own), admin | **only** `public.record_attempt()`, called by the `grade-attempt` Edge Function with the service role. The app never sends a score | **M3** |
| `evidence_items` | what proves a skill: a passed challenge (`challenge_id`, best `score`) or a rated project (`project_id`, `title`, `rating` of `out_of`, `link`) | the student (own), admin | **only** M3's `record_attempt()` (one row per passed challenge) and M4's `submit_micro_project_rating` (one row per verified project skill). The app never writes here | **M5** |
| `skill_visibility` | a student's choice to hide or show a skill on the public passport. **No row = shown** | the student (own), admin | the student (add / change / remove own) | **M5** |
| `share_links` | a student's public link: `slug` (drawn by the database: name + 6 random characters) and `is_public` | the student (own), admin. Visitors read a public passport only through `public_passport(slug)` | the student makes, switches and deletes own; `renew_share_link()` swaps the slug | **M5** |

"Everyone" includes signed-out visitors: onboarding shows roles and roadmaps before sign-up.

## Rules the database enforces

- **Profile's used skills** can be replaced or cleared by the student on their own `student_profiles` row. The array accepts distinct catalogue skill IDs. These self-reported choices are separate from `student_skills` and leave Readiness and Fit scores unchanged.
- **Profile's target role** can be changed by the student on their own row. `student_profiles.job_role_id` references `job_roles`; Profile reloads the new role's weights and uses the same student skill statuses to recalculate Readiness.
- **M2 Readiness** is shared by Home, the Readiness screen and Profile through `apps/mobile/lib/readiness.ts`. It reads the selected role, its ordered `job_role_skills` weights and the student's own `student_skills` statuses. A missing status counts as Not yet. The fit engine calculates the current result and the gap to Ready.
- **M2 project Fit** uses the requirements in `micro_project_skills` and the student's skill statuses. Requirements count equally and missing status earns zero. `fit()` in `apps/mobile/lib/fitEngine.ts` calculates the percentage independently of the student's target role and aim.
- **M2 saved matches** use one row per `(owner_id, project_id)`. Only the owner may read or delete their rows, and only open projects can be saved. Deleting a project or its student owner removes the row. If a project closes, its owner can still remove the saved entry without receiving the closed brief.

- **Sign-up** makes the `profiles` row and the role's own row from what the app or portal sends — student: `job_role_id`, `programme_id`, `year`, `used_skill_ids` · company: `company_name`, `ssm_no`, `website` · mentor: `join_code`, `job_title` · coordinator: `faculty`. Unknown values are dropped. Sign-up can't choose admin. Companies, mentors and coordinators start `pending` until an admin approves them (mentors since `20261208163515_mentor_approval.sql`); a mentor can only sign up with an approved company's join code, which links them to it. Until approved, a mentor can't create a project, see applications or rate (Module 4's policies ask for an active mentor).
- **Company documents** live in the private `company-documents` bucket, in the company's own folder; only it and admins read them.
- **Skill status only moves forward**, and `verified` only after `practised`. The timestamps (`practised_at`, `verified_at`) are set by the database, not by the writer.
- **A skill a student holds can't be deleted** (M1's delete page should say so, not crash).
- **A skill a micro-project needs can't be deleted** (`micro_project_skills.skill_id` uses `on delete restrict`); M1's delete page should report the database refusal.
- **M4:** a project is owned by its mentor; its company can read projects and application counts through the mentor's company link. A student reads open projects, keeps access to projects they applied to, and applies only after practising or verifying every required skill. The student owns the application; only its mentor can decide it. Application state changes are enforced by a database trigger; the student may withdraw only while it is `applied`. `20261204095905_m4_deliverables_ratings.sql` adds the agreed forward-only deletion restrictions, hand-in and rating tables, and the private Verified-writing function. When it verifies a required skill, the function also writes project evidence to `evidence_items` for the passport. `20261205120300_m4_student_project_access.sql` exposes only the mentor name, role and company name for an open or applied-to project. `20261205122430_m4_project_brief_and_company_report.sql` stores project capacity, duration, hand-in instructions and five rubric criteria; it enforces the accepted-student capacity and returns company-only completion aggregates through a guarded RPC. Student account deletion still cascades through their application evidence.
- **M3:** a pass is a score ≥ `challenge_rules().pass_mark` (70); a skill becomes `practised` after `passes_to_practise` (3) **different** live challenges in it are passed — repeats count once (`skill_passes()`). A challenge with attempts can't be deleted: retire it (`status = 'retired'`); students keep their passes.
- **M3 portal:** an admin adds, edits, retires and deletes challenges, but only the `challenge-admin` function (service role) sets `live`, after proving it; editing a live challenge or its key takes it back to `draft`. A challenge with attempts can't be deleted (retire it). Coordinators read `attempts`, `student_skills` and students' `profiles` for the practice report (`practice_report()`).
- **M5:** `passport_skills(student)` is the one place a passport's skills and evidence are summed up (Practised and Verified only; `passed` = different challenges passed, `best` = best score, `projects` = rated projects). The app reads it for the student; `public_passport(slug)` reads it for a visitor and returns only a **public** link's **shown** skills, the name and the target role — never an id or email. A new skill is shown until the student hides it.
- **M5 skill shortage:** `skill_supply()` gives an active admin or coordinator, per role × roadmap skill, the job-ad weight, the students aiming at the role (`student_profiles.job_role_id`) and how many are Verified / Practised — counts only, no student rows (it refuses everyone else). The score is worked out in one place, `apps/web/src/lib/shortage.ts`: shortage = weight × the share not Verified; a role's gap = the sum.
- **M4 → M5 (Fiona):** `private.submit_micro_project_rating` writes one `evidence_items` row per skill it changes from `practised` to `verified`: student, skill, `source = 'project'`, project id and title, verification rating out of 5, and the submitted work link when it is a valid HTTPS URL (otherwise null). The passport and public page show this evidence with no other change.
- Deleting an account deletes its rows everywhere when the related records allow it. A mentor who owns micro-projects must hand them over first; project ownership uses restrict rules so its applications, deliverables and ratings are preserved.

## Plugging your module in

- **Point at a student** with `references public.student_profiles (id) on delete cascade`, at any user with `public.profiles (id)`, at a skill with `references public.skills (id)`. Your owner column is still `owner_id … references auth.users (id)` when the row belongs to whoever made it.
- **Admin-only writes** in a policy: `with check ((select private.is_admin()))`.
- **Writing a skill status** (M3, M4): a `security definer` function in the `private` schema that checks the evidence (3 passes ≥ 70 %, or a mentor rating ≥ 3) and then inserts or updates `student_skills`. Ask Azim before you write it. M3's is `public.record_attempt()` instead: its caller is an Edge Function using the service role over the API, which only reaches `public`, so it is a plain (invoker) function executable by `service_role` alone.
- **Mobile reads** go in `lib/<area>.ts`: TEST MODE first (`isTestMode` → demo data), else `supabase().from(…)`. Screens load them with `useLoad(getSomething)` (`lib/useLoad.ts`), which gives `data`, `error` and `reload`; examples: `getTargetRoles()` in `lib/auth.ts`, the onboarding screen.
- **Test your table**: add your two-account checks to `scripts/db-check.mjs` (copy a block there) and run `pnpm db:check`. It runs every migration on a throwaway Postgres on your laptop, then the checks, with no Supabase account. CI runs it on every PR.

## Run the app on real data

Real data needs `EXPO_PUBLIC_TEST_MODE=0` and the Supabase URL + publishable key in `apps/mobile/.env` (Azim shares them; they're safe in the app, rule 5). Sign up through onboarding with any email. TEST MODE stays the default for building screens on demo data.
