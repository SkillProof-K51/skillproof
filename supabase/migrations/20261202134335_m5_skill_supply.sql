-- Module 5 (Azim, #26 PR B): the supply side of the skill shortage report.
--
-- For every skill on a role's roadmap: its job-ad weight (Module 1's demand), how many students
-- aim at that role, and how many of them are Verified / Practised in it. Counts only — no student
-- row, name or id leaves this function. The shortage score itself is worked out from these counts
-- in one place in the portal (apps/web/src/lib/skill-shortage.ts, rule 2).
--
-- Picks (Azim, 2 Dec): shortage = weight × the share of the role's students NOT Verified;
-- supply = Verified (Practised shown beside it); a role's supply = the students aiming at it.
--
-- Definer, because a coordinator can't read student_profiles (Module 2's table) row by row, and
-- shouldn't need to: they get the totals. It refuses anyone but an active admin or coordinator.
create function public.skill_supply()
returns table (
  job_role_id text,
  role        text,
  skill_id    text,
  skill       text,
  "position"  int,
  weight      int,
  students    int,
  verified    int,
  practised   int
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role in ('admin', 'coordinator') and status = 'active'
  ) then
    raise exception 'only an admin or a coordinator reads the skill shortage report' using errcode = '42501';
  end if;

  return query
  with aiming as (
    select sp.job_role_id, sp.id as student_id
    from public.student_profiles sp
    join public.profiles p on p.id = sp.id and p.role = 'student' and p.status = 'active'
    where sp.job_role_id is not null
  )
  select
    jrs.job_role_id,
    jr.name,
    jrs.skill_id,
    sk.name,
    jrs.position::int,
    jrs.weight::int,
    (select count(*) from aiming a where a.job_role_id = jrs.job_role_id)::int,
    (select count(*) from aiming a join public.student_skills ss on ss.student_id = a.student_id
       where a.job_role_id = jrs.job_role_id and ss.skill_id = jrs.skill_id and ss.status = 'verified')::int,
    (select count(*) from aiming a join public.student_skills ss on ss.student_id = a.student_id
       where a.job_role_id = jrs.job_role_id and ss.skill_id = jrs.skill_id and ss.status = 'practised')::int
  from public.job_role_skills jrs
  join public.job_roles jr on jr.id = jrs.job_role_id
  join public.skills sk on sk.id = jrs.skill_id
  order by jr.name, jrs.position;
end;
$$;
revoke execute on function public.skill_supply() from public, anon;
grant execute on function public.skill_supply() to authenticated;
comment on function public.skill_supply() is 'Module 5: per role and roadmap skill — the job-ad weight, students aiming at the role, and how many are Verified / Practised. Counts only; admins and coordinators.';
