-- Module 3 (Azim, #25 PR B2): the portal's Challenges page and the practice report.
--
-- Picks (Azim, 2 Dec): a challenge goes live only after the grader proves it (its answer scores
-- 100, its starting code fails; an Explain it has a full rubric), and the practice report is for
-- the admin and coordinators.

-- ─── prove before live ───────────────────────────────────────────────────────────────────────
-- An admin adds, edits, retires and deletes challenges from the portal (RLS: admins only), but
-- can't make one live: only the challenge-admin Edge Function does that (service role), after
-- proving it. Editing a live challenge, or its answer key, takes it back to draft until it is
-- proven again — so what students see is always what was proven. Migrations (as the owner) and
-- the service role are trusted.
create function private.guard_challenge_live()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user <> 'authenticated' then
    return new;
  end if;
  if tg_op = 'INSERT' and new.status = 'live' then
    raise exception 'a new challenge starts as a draft: prove it to go live' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and new.status = 'live' and old.status <> 'live' then
    raise exception 'prove the challenge to make it live (Go live in the portal)' using errcode = '42501';
  end if;
  if tg_op = 'UPDATE' and old.status = 'live' and new.status = 'live'
     and (new.skill_id, new.kind, new.mode, new.language, new.title, new.task, new.code, new.options, new.minutes)
         is distinct from (old.skill_id, old.kind, old.mode, old.language, old.title, old.task, old.code, old.options, old.minutes) then
    new.status := 'draft';
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_challenge_live() from public, anon, authenticated;

create trigger challenges_guard_live
  before insert or update on public.challenges
  for each row execute function private.guard_challenge_live();

create trigger challenges_updated_at
  before update on public.challenges
  for each row execute function private.set_updated_at();

-- a changed answer key takes its live challenge back to draft (as the admin: RLS lets them)
create function private.key_change_unproves()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    update public.challenges set status = 'draft'
    where id = coalesce(new.challenge_id, old.challenge_id) and status = 'live';
  end if;
  return coalesce(new, old);
end;
$$;
revoke execute on function private.key_change_unproves() from public, anon, authenticated;

create trigger challenge_keys_unprove
  after insert or update or delete on public.challenge_keys
  for each row execute function private.key_change_unproves();

create trigger challenge_keys_updated_at
  before update on public.challenge_keys
  for each row execute function private.set_updated_at();

-- ─── coordinators read practice (the report) ─────────────────────────────────────────────────
create function private.is_coordinator()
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

create policy "profiles: a coordinator reads students"
  on public.profiles for select
  to authenticated
  using (role = 'student' and (select private.is_coordinator()));

create policy "student skills: a coordinator reads all"
  on public.student_skills for select
  to authenticated
  using ((select private.is_coordinator()));

create policy "attempts: a coordinator reads all"
  on public.attempts for select
  to authenticated
  using ((select private.is_coordinator()));

-- ─── practice_report(): per student and per skill, in one place (rule 2) ────────────────────
-- attempts · passed (attempts at the pass mark) · pass rate % · average score · days from the
-- first attempt in the skill to Practised (null until Practised). Integers. Invoker: an admin or a
-- coordinator sees everyone; a student only themself (RLS).
create function public.practice_report()
returns table (
  student_id        uuid,
  student           text,
  skill_id          text,
  skill             text,
  attempts          int,
  passed            int,
  pass_rate         int,
  average_score     int,
  status            public.skill_status,
  days_to_practised int
)
language sql
stable
set search_path = ''
as $$
  select
    a.student_id,
    p.full_name,
    a.skill_id,
    sk.name,
    count(*)::int,
    count(*) filter (where a.passed)::int,
    round(100.0 * count(*) filter (where a.passed) / count(*))::int,
    round(avg(a.score))::int,
    coalesce(ss.status, 'not_yet'),
    case when ss.practised_at is not null
      then greatest(0, ss.practised_at::date - min(a.created_at)::date)
    end
  from public.attempts a
  join public.profiles p on p.id = a.student_id
  join public.skills sk on sk.id = a.skill_id
  left join public.student_skills ss on ss.student_id = a.student_id and ss.skill_id = a.skill_id
  group by a.student_id, p.full_name, a.skill_id, sk.name, ss.status, ss.practised_at
  order by p.full_name, sk.name;
$$;
revoke execute on function public.practice_report() from public, anon;
grant execute on function public.practice_report() to authenticated;
comment on function public.practice_report() is 'Module 3: the practice report — per student and skill: attempts, passes, pass rate, average score, days to Practised. Admins and coordinators see everyone; a student sees themself.';
