-- Course map (Module 1, issue #23; owner Iskandar): the faculty's courses and the skills each one
-- teaches. The curriculum gap report (PR B) reads it: a skill counts as covered for a role when some
-- course teaches it.
--
-- How this file is written (AGENTS.md rules 1, 11), the same as the shared core's catalogue:
--   · Each table: revoke the project's default grants → grant back exactly → RLS on → policies.
--   · Anyone signed in reads; only an active admin or coordinator writes (spec › Users: the coordinator
--     "maps courses to skills"). Unlike the catalogue, a visitor reads nothing: no page before sign-up
--     shows it. There is no owner column: like the catalogue, the role is the gate.
--   · private.is_coordinator() is private.is_admin()'s twin. A coordinator who is still pending (or
--     was rejected) is no coordinator.
--   · A map row is only the pair (course, skill), so it is added and removed, never edited — the same
--     as micro_project_skills. It goes with its course and with its skill: unlike a skill a student
--     holds or a project needs, a skill a course teaches CAN be deleted, and it leaves every map.
--     A corrected course code reaches its map (on update cascade).
--   · The four demo courses are in seed.sql, not here. Once applied, never edit this file — write the
--     next migration (rule 11).

-- private.is_coordinator(): an active coordinator is calling. Definer so a policy can read profiles
-- whoever is signed in. Policies need EXECUTE, not schema usage. Module 3's
-- 20261202125709_m3_challenge_admin_and_report.sql creates this same function; `create or replace`
-- with that body keeps this file working whether or not that one has been run on the project yet.
create or replace function private.is_coordinator()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'coordinator' and status = 'active'
  );
$$;
revoke execute on function private.is_coordinator() from public, anon;
grant execute on function private.is_coordinator() to authenticated;

-- ─── courses ────────────────────────────────────────────────────────────────────────────────
-- The code is the id, as the faculty writes it without the space: BITM2113.
create table public.courses (
  code        text primary key check (code ~ '^[A-Z0-9]{4,12}$'),
  name        text not null check (char_length(name) between 1 and 120),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
comment on table public.courses is 'The faculty''s courses, by code (BITM2113). Module 1 owns it; an admin or an active coordinator edits it.';

create trigger courses_set_updated_at
  before update on public.courses
  for each row execute function private.set_updated_at();

-- ─── course_skills: what each course teaches ────────────────────────────────────────────────
create table public.course_skills (
  course_code text not null references public.courses (code) on update cascade on delete cascade,
  skill_id    text not null references public.skills (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (course_code, skill_id)
);
comment on table public.course_skills is 'Which skills a course teaches, one row each. A skill counts as covered for a role when some course teaches it (the curriculum gap report).';

-- The primary key finds a course's skills; this finds the courses that teach a skill.
create index course_skills_skill_idx on public.course_skills (skill_id);

revoke all on table public.courses, public.course_skills from anon, authenticated;
grant select on public.courses, public.course_skills to authenticated;
grant insert (code, name), update (code, name) on public.courses to authenticated;
grant delete on public.courses to authenticated;
grant insert (course_code, skill_id), delete on public.course_skills to authenticated;
grant all on public.courses, public.course_skills to service_role;

alter table public.courses enable row level security;
alter table public.course_skills enable row level security;

create policy "courses: signed-in users read"
  on public.courses for select
  to authenticated
  using (true);

create policy "courses: admin or coordinator adds"
  on public.courses for insert
  to authenticated
  with check ((select private.is_admin()) or (select private.is_coordinator()));

create policy "courses: admin or coordinator edits"
  on public.courses for update
  to authenticated
  using ((select private.is_admin()) or (select private.is_coordinator()))
  with check ((select private.is_admin()) or (select private.is_coordinator()));

create policy "courses: admin or coordinator deletes"
  on public.courses for delete
  to authenticated
  using ((select private.is_admin()) or (select private.is_coordinator()));

create policy "course skills: signed-in users read"
  on public.course_skills for select
  to authenticated
  using (true);

create policy "course skills: admin or coordinator adds"
  on public.course_skills for insert
  to authenticated
  with check ((select private.is_admin()) or (select private.is_coordinator()));

create policy "course skills: admin or coordinator removes"
  on public.course_skills for delete
  to authenticated
  using ((select private.is_admin()) or (select private.is_coordinator()));
