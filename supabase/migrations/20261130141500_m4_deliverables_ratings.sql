-- M4 PR A: preserve project history, collect student hand-ins and mentor ratings,
-- and make the database the only path that writes a Verified skill.

alter table public.micro_projects
  drop constraint micro_projects_owner_id_fkey,
  add constraint micro_projects_owner_id_fkey
    foreign key (owner_id) references public.mentors (id) on delete restrict;

alter table public.applications
  drop constraint applications_project_id_fkey,
  add constraint applications_project_id_fkey
    foreign key (project_id) references public.micro_projects (id) on delete restrict;

comment on constraint micro_projects_owner_id_fkey on public.micro_projects is
  'A mentor cannot be removed while they own projects; close or hand them over first.';
comment on constraint applications_project_id_fkey on public.applications is
  'A project cannot be removed while student applications still refer to it.';

-- Each hand-in belongs to its student and accepted application. Attempt 2 is allowed only
-- after attempt 1 has a rating below 3; an application can never have a third attempt.
create table public.deliverables (
  id             uuid primary key default gen_random_uuid(),
  owner_id       uuid not null references public.student_profiles (id) on delete cascade,
  application_id uuid not null references public.applications (id) on delete cascade,
  attempt        smallint not null check (attempt in (1, 2)),
  link           text not null check (char_length(btrim(link)) between 1 and 2048),
  reflection     text not null check (
    char_length(reflection) <= 10000
    and case when btrim(reflection) = '' then 0
      else cardinality(regexp_split_to_array(btrim(reflection), '\s+')) end <= 150
  ),
  handed_in_at   timestamptz not null default now(),
  unique (application_id, attempt)
);
comment on table public.deliverables is 'A student''s hand-in for an accepted M4 application; one resubmission is allowed after a rating below 3.';

create table public.ratings (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references public.mentors (id) on delete restrict,
  deliverable_id      uuid not null unique references public.deliverables (id) on delete cascade,
  scores              smallint[] not null check (
    array_ndims(scores) = 1 and cardinality(scores) = 5
    and scores[1] between 1 and 5 and scores[2] between 1 and 5
    and scores[3] between 1 and 5 and scores[4] between 1 and 5
    and scores[5] between 1 and 5
  ),
  verification_score smallint not null check (verification_score between 1 and 5),
  comment             text not null default '' check (char_length(comment) <= 2000),
  rated_at            timestamptz not null default now()
);
comment on table public.ratings is 'One mentor rating per M4 deliverable. verification_score is calculated and persisted only by submit_micro_project_rating.';

create index deliverables_application_idx on public.deliverables (application_id, attempt);
create index ratings_owner_rated_idx on public.ratings (owner_id, rated_at desc);

create function private.can_submit_m4_deliverable(p_application_id uuid, p_owner_id uuid, p_attempt smallint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select p_owner_id = (select auth.uid()) and exists (
    select 1 from public.applications a
    where a.id = p_application_id and a.owner_id = (select auth.uid()) and a.status = 'accepted'
      and (
        (p_attempt = 1 and not exists (select 1 from public.deliverables d where d.application_id = a.id))
        or (p_attempt = 2 and exists (
          select 1 from public.deliverables d
          join public.ratings r on r.deliverable_id = d.id
          where d.application_id = a.id and d.attempt = 1 and r.verification_score < 3
        ))
      )
  );
$$;
revoke execute on function private.can_submit_m4_deliverable(uuid, uuid, smallint) from public, anon;
grant execute on function private.can_submit_m4_deliverable(uuid, uuid, smallint) to authenticated;

-- The status column is still the API surface, but its legal transitions are enforced here.
-- Students may withdraw their own applied application. Its mentor may accept or reject it.
-- Only the verified-rating function may move accepted to completed.
create function private.guard_application_status()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_rating_submission boolean := coalesce(current_setting('m4.rating_submission', true), 'off') = 'on';
begin
  if new.status = old.status then return new; end if;

  if old.status = 'applied' and new.status = 'withdrawn'
     and old.owner_id = (select auth.uid()) then
    return new;
  end if;

  if old.status = 'applied' and new.status in ('accepted', 'rejected')
     and exists (
       select 1 from public.micro_projects mp
       join public.profiles p on p.id = (select auth.uid())
       where mp.id = old.project_id and mp.owner_id = (select auth.uid())
         and p.role = 'mentor' and p.status = 'active'
     ) then
    return new;
  end if;

  if old.status = 'accepted' and new.status = 'completed' and v_rating_submission then
    return new;
  end if;

  raise exception 'application status transition is not allowed (% to %)', old.status, new.status
    using errcode = '23514';
end;
$$;
revoke execute on function private.guard_application_status() from public, anon, authenticated;
create trigger applications_status_guard
  before update of status on public.applications
  for each row execute function private.guard_application_status();

create policy "applications: student withdraws own pending application"
  on public.applications for update
  to authenticated
  using (owner_id = (select auth.uid()) and status = 'applied')
  with check (owner_id = (select auth.uid()) and status = 'withdrawn');

-- Students may read their own submissions; the project's mentor may read submissions for review.
revoke all on table public.deliverables from anon, authenticated;
grant select on public.deliverables to authenticated;
grant insert (id, owner_id, application_id, attempt, link, reflection) on public.deliverables to authenticated;
grant all on public.deliverables to service_role;
alter table public.deliverables enable row level security;

create policy "deliverables: student or owning mentor reads"
  on public.deliverables for select to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.applications a
      join public.micro_projects mp on mp.id = a.project_id
      where a.id = application_id and mp.owner_id = (select auth.uid())
    )
    or (select private.is_admin())
  );

create policy "deliverables: student submits an accepted application"
  on public.deliverables for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'student' and p.status = 'active'
    )
    and (select private.can_submit_m4_deliverable(application_id, owner_id, attempt))
  );

revoke all on table public.ratings from anon, authenticated;
grant select on public.ratings to authenticated;
grant all on public.ratings to service_role;
alter table public.ratings enable row level security;

create policy "ratings: student or owning mentor reads"
  on public.ratings for select to authenticated
  using (
    exists (
      select 1 from public.deliverables d
      join public.applications a on a.id = d.application_id
      where d.id = deliverable_id and a.owner_id = (select auth.uid())
    )
    or exists (
      select 1 from public.deliverables d
      join public.applications a on a.id = d.application_id
      join public.micro_projects mp on mp.id = a.project_id
      where d.id = deliverable_id and mp.owner_id = (select auth.uid())
    )
    or (select private.is_admin())
  );

-- Use a definer predicate so this narrow profile policy cannot recurse through project RLS.
create function private.is_m4_applicant(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.applications a
    join public.micro_projects mp on mp.id = a.project_id
    where a.owner_id = p_student_id and mp.owner_id = (select auth.uid())
      and exists (
        select 1 from public.profiles me
        where me.id = (select auth.uid()) and me.role = 'mentor' and me.status = 'active'
      )
  );
$$;
revoke execute on function private.is_m4_applicant(uuid) from public, anon;
grant execute on function private.is_m4_applicant(uuid) to authenticated;

-- Profiles are revealed to the mentor only for students applying to that mentor's work.
create policy "profiles: owning mentor reads applicants"
  on public.profiles for select to authenticated
  using ((select private.is_m4_applicant(profiles.id)));

-- Definer implementation is private. The public RPC is invoker-only for PostgREST and
-- forwards the authenticated identity unchanged; no public SECURITY DEFINER function is added.
grant usage on schema private to authenticated;
create function private.submit_micro_project_rating(
  p_deliverable_id uuid,
  p_scores smallint[],
  p_comment text default ''
)
returns smallint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_student uuid;
  v_application uuid;
  v_project uuid;
  v_attempt smallint;
  v_owner uuid;
  v_score smallint;
  v_skill_count integer;
  v_ready_count integer;
begin
  if array_ndims(p_scores) <> 1 or cardinality(p_scores) <> 5
     or exists (select 1 from unnest(p_scores) as score(value) where value is null or value < 1 or value > 5) then
    raise exception 'provide five whole-number rubric scores from 1 to 5' using errcode = '22023';
  end if;
  if char_length(coalesce(p_comment, '')) > 2000 then
    raise exception 'rating comment is too long' using errcode = '22023';
  end if;

  select d.owner_id, d.application_id, d.attempt, mp.id, mp.owner_id
    into v_student, v_application, v_attempt, v_project, v_owner
  from public.deliverables d
  join public.applications a on a.id = d.application_id
  join public.micro_projects mp on mp.id = a.project_id
  where d.id = p_deliverable_id and a.status = 'accepted';

  if not found then raise exception 'accepted deliverable not found' using errcode = 'P0002'; end if;
  if v_owner is distinct from (select auth.uid()) then
    raise exception 'only the project''s mentor may rate this hand-in' using errcode = '42501';
  end if;
  if exists (select 1 from public.ratings r where r.deliverable_id = p_deliverable_id) then
    raise exception 'this hand-in already has a rating' using errcode = '23505';
  end if;

  -- Floor is intentional: a 2.6 average is below the spec's 3/5 threshold.
  v_score := floor((p_scores[1] + p_scores[2] + p_scores[3] + p_scores[4] + p_scores[5])::numeric / 5)::smallint;

  if v_score >= 3 then
    select count(*), count(*) filter (where ss.status = 'practised')
      into v_skill_count, v_ready_count
    from public.micro_project_skills mps
    left join public.student_skills ss
      on ss.student_id = v_student and ss.skill_id = mps.skill_id
    where mps.project_id = v_project;
    if v_skill_count <> v_ready_count then
      raise exception 'every required skill must be practised before it can be verified' using errcode = '23514';
    end if;
  end if;

  insert into public.ratings (owner_id, deliverable_id, scores, verification_score, comment)
  values ((select auth.uid()), p_deliverable_id, p_scores, v_score, coalesce(p_comment, ''));

  if v_score >= 3 then
    update public.student_skills ss
      set status = 'verified'
    from public.micro_project_skills mps
    where mps.project_id = v_project and ss.student_id = v_student
      and ss.skill_id = mps.skill_id and ss.status = 'practised';

    -- M5 adds this evidence table. Keep this migration usable on its own; once the
    -- passport migration is applied, every skill verified by this rating gets evidence.
    if to_regclass('public.evidence_items') is not null then
      insert into public.evidence_items
        (student_id, skill_id, source, project_id, title, rating, out_of, link)
      select v_student, mps.skill_id, 'project', v_project, mp.title, v_score, 5,
        case when d.link ~ '^https://' and char_length(d.link) <= 500 then d.link else null end
      from public.micro_project_skills mps
      join public.student_skills ss
        on ss.student_id = v_student and ss.skill_id = mps.skill_id and ss.status = 'verified'
      join public.micro_projects mp on mp.id = mps.project_id
      join public.deliverables d on d.id = p_deliverable_id
      where mps.project_id = v_project;
    end if;

    perform set_config('m4.rating_submission', 'on', true);
    update public.applications set status = 'completed' where id = v_application;
  elsif v_attempt = 2 then
    perform set_config('m4.rating_submission', 'on', true);
    update public.applications set status = 'completed' where id = v_application;
  end if;

  return v_score;
end;
$$;
revoke all on function private.submit_micro_project_rating(uuid, smallint[], text) from public, anon;
grant execute on function private.submit_micro_project_rating(uuid, smallint[], text) to authenticated;

create function public.submit_micro_project_rating(
  p_deliverable_id uuid,
  p_scores smallint[],
  p_comment text default ''
)
returns smallint
language sql
security invoker
set search_path = ''
as $$
  select private.submit_micro_project_rating(p_deliverable_id, p_scores, p_comment);
$$;
revoke all on function public.submit_micro_project_rating(uuid, smallint[], text) from public, anon;
grant execute on function public.submit_micro_project_rating(uuid, smallint[], text) to authenticated;
