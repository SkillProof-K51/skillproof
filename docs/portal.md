# The web portal: design and set-up

The portal (`apps/web`) is where companies, mentors, university coordinators and admins work. Students use the app. Designed and approved 28 Oct 2026 (Azim): all four web roles in one shell, mentors join with a company code, coordinators register and wait for approval, shadcn/ui in look A. Since 9 Dec (Dr. Farah, 3 Dec meeting) a mentor waits for the admin too: the code links them to the company, the admin lets them in. How to build a page in it: [`ui.md` › The web portal](ui.md#the-web-portal).

## 1. Who gets in, and how

| Account | Registers at | Gives us | Starts as | Approved by | Lands on |
|---|---|---|---|---|---|
| Company | `/register/company` | company name, SSM registration no., website (optional); the SSM document after the first sign-in | pending | admin | `/waiting` → `/company` |
| Mentor | `/register/mentor`, with the company's **join code** | name, job title | pending, linked to that company | admin (the company gives the code first) | `/waiting` → `/mentor` |
| Coordinator | `/register/coordinator` | name, faculty | pending | admin | `/waiting` → `/coordinator` |
| Admin | — | — | set once in the SQL editor (`update profiles set role = 'admin' where …`) | — | `/admin/approvals` |
| Student | the app | — | — | — | `/students` ("the app is yours") |

- **Join codes** (`XXXX-XXXX`, 32 characters that can't be misread) are drawn by the database. A company draws a new one on its page; the old one stops working; mentors already linked stay. A code only works once its company is approved.
- **Approval**: only an *active admin* can change an account's status or role through the API, and a role only moves between coordinator and admin. The database enforces both, so the portal never needs Supabase's secret key.
- **The SSM document** is uploaded on the waiting page (not at sign-up), so it still works when email confirmation is on and there's no session yet. It goes into the private `company-documents` bucket, in the company's own folder; only the company and admins can read it (the admin's link lasts one minute).

## 2. Pages

| Route | Who | What | Built by |
|---|---|---|---|
| `/sign-in`, `/register/*`, `/forgot-password`, `/reset-password` | anyone | sign in, register, reset a password (the app's reset link opens here too) | shared core |
| `/waiting` | a waiting / rejected company, mentor or coordinator | the status; a company uploads its document; a mentor sees which company they joined | shared core |
| `/admin/approvals` | admin | companies, mentors (with their company and job title) and coordinators waiting: view a company's document, approve, reject | shared core |
| `/admin/accounts` | admin | every account, read-only, in tabs: companies (status, mentor count), mentors (their company, status), coordinators, students (target role, programme), admins | shared core |
| `/company` | company | join code, mentors (each one approved or still waiting for the admin), details | shared core |
| `/mentor`, `/coordinator` | mentor, coordinator | home | shared core |
| `/admin/skills` | admin | the skill catalogue: add, rename / describe, delete. A skill that students hold, a micro-project needs, a challenge is written for, or a passport points at is refused by the database, and one still on a roadmap is kept by the portal, each in words | Module 1 · Iskandar |
| `/admin/roles`, `/admin/roles/[id]` | admin | roles: add, rename / describe, delete (kept while a student aims at it); a role's roadmap: add / remove skills, reorder, set weights. It saves only when the weights add up to 100 | Module 1 · Iskandar |
| `/coordinator/course-maps` | admin, coordinator | faculty courses and which catalogue skills each course teaches: add / edit (code updates cascade) / delete a course, and tick or untick mapped skills | Module 1 · Iskandar |
| `/reports/curriculum-gap` | admin, coordinator | curriculum gap report: job-ad demand per role against skills taught by mapped courses, biggest gaps first (all roadmap skills and gaps-only tabs) | Module 1 · Iskandar |
| `/company/micro-projects`, `/mentor/micro-projects` | company, mentor | project and application-count lists (read-only first build) | Module 4 · Fiona |
| `/admin/challenges`, `/admin/challenges/new`, `/admin/challenges/[id]` | admin | add, edit, retire and delete challenges; **Prove and go live** (the grader proves it first); **Suggest a variant (AI)** saves a draft | Module 3 · Azim |
| `/reports/practice` | admin, coordinator | practice report: per skill, and per student × skill (attempts, pass rate, average score, days to Practised) | Module 3 · Azim |
| `/reports/skill-shortage` | admin, coordinator | skill shortage report: each role's job-ad demand against students who are Verified, biggest gaps first | Module 5 · Azim |
| `/p/[slug]` | anyone, signed in or not | a student's public Skill Passport (only while public, only the skills they show; not indexed) | Module 5 · Azim |
| `/admin/programmes` | admin | the faculty's programmes, the list students pick from at sign-up: add, rename, delete (kept while a student is on it) | shared core |
| `/kit` | anyone (dev) | every component, live | — |

## 3. Database

`supabase/migrations/20261027201000_portal_accounts.sql`: `companies`, `mentors`, `coordinators`, `profiles.email`, the approval guard, sign-up for coordinators and mentors, the documents bucket. Who reads and writes what: [`data-contracts.md`](data-contracts.md). Every rule is tried offline by `pnpm db:check`, which every PR runs in CI. Later modules add their own tables the same way: see `data-contracts.md`.

## 4. How it's built

- `src/proxy.ts` keeps the Supabase session cookie fresh (and never cacheable). It doesn't decide access.
- `src/lib/account.ts`: `getAccount()` (who is signed in), `homeFor()` (where they land), `requireAccount(roles)` at the top of every page and action.
- `src/lib/auth-actions.ts` (server actions) + `src/lib/auth-rules.ts` (the rules and their messages); forms share `FormField`, `FormMessage`, `SubmitButton`.
- `/auth/callback` (a page) finishes Supabase's default email links: `?code=` when the portal asked, the tokens after `#` when the app asked (only the browser can read those). `/auth/confirm` (a route) takes token-hash links, for when our own templates are in (§5).
- **TEST MODE** (`NEXT_PUBLIC_TEST_MODE=1`): demo accounts and data in `src/lib/demo/`, the yellow strip with the view switcher. Nothing touches Supabase.
- No Cache Components: every page depends on who's signed in, and with it on each session read needs a `<Suspense>` boundary or the build fails.

## 5. Supabase settings (Azim, in the dashboard)

1. **Authentication → URL Configuration → Site URL**: `http://localhost:3000` for now; the Vercel address once the portal is online.
2. Same page, **Redirect URLs**: add `http://localhost:3000/**` (later the Vercel address + `/**` too). Reset links land on `/auth/callback`, so it must be allowed. The app finds the portal through `EXPO_PUBLIC_PORTAL_URL`.
3. **Before the Progress III demo: our own email sender (custom SMTP).** Supabase's built-in email only reaches people on the project's team, at most 2 emails an hour, and isn't meant for real use: companies, mentors and students wouldn't get their reset or confirmation emails. A free sender (Brevo, or a Gmail app password) goes in Authentication → Emails → SMTP Settings; then turn **Confirm email** back on. Custom SMTP also unlocks the email templates, which can then use the token-hash links (they work whichever device asked):
   - Reset Password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
   - Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email&next=/`

## 6. Not yet

The module pages above (their owners) · putting the portal online (Vercel, once every module is complete; it runs locally until then) · dark mode · an admin page to promote a coordinator (SQL editor until then).
