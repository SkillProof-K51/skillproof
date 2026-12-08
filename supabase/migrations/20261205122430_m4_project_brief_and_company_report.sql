-- M4 web workflow: persist the brief fields used by mentor forms and expose only
-- company-level completion aggregates to the owning company.

alter table public.micro_projects
  add column places smallint not null default 4 check (places between 1 and 100),
  add column duration_weeks smallint not null default 2 check (duration_weeks between 1 and 52),
  add column deliverables text[] not null default array['A live link or public repository', 'A reflection of up to 150 words']::text[],
  add column rubric text[] not null default array[
    'Meets the project brief', 'Works as described', 'Clear and usable',
    'Uses appropriate technical practices', 'Explains the work and learning'
  ]::text[];

alter table public.micro_projects
  add constraint micro_projects_deliverables_check check (
    cardinality(deliverables) between 1 and 5
  ),
  add constraint micro_projects_rubric_check check (
    cardinality(rubric) = 5
  );

grant update (places, duration_weeks, deliverables, rubric) on public.micro_projects to authenticated;
grant insert (places, duration_weeks, deliverables, rubric) on public.micro_projects to authenticated;

-- Companies create a project brief and assign it to one of their own mentors.
create policy "micro projects: company creates for own mentors"
  on public.micro_projects for insert to authenticated
  with check (exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = owner_id
  ));

create policy "micro projects: company publishes own mentors projects"
  on public.micro_projects for update to authenticated
  using (exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = owner_id
  ))
  with check (exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = owner_id
  ));

create policy "project skills: company manages own mentors projects"
  on public.micro_project_skills for all to authenticated
  using (exists (
    select 1 from public.micro_projects mp
    join public.mentors m on m.id = mp.owner_id
    join public.companies c on c.id = m.company_id
    join public.profiles p on p.id = c.owner_id
    where mp.id = project_id and c.owner_id = (select auth.uid())
      and p.role = 'company' and p.status = 'active'
  ))
  with check (exists (
    select 1 from public.micro_projects mp
    join public.mentors m on m.id = mp.owner_id
    join public.companies c on c.id = m.company_id
    join public.profiles p on p.id = c.owner_id
    where mp.id = project_id and c.owner_id = (select auth.uid())
      and p.role = 'company' and p.status = 'active'
  ));

comment on column public.micro_projects.places is 'Maximum accepted students for this project.';
comment on column public.micro_projects.duration_weeks is 'Expected project duration in weeks.';
comment on column public.micro_projects.deliverables is 'Student hand-in instructions shown in the mobile app.';
comment on column public.micro_projects.rubric is 'Five mentor rating criteria, each scored from 1 to 5.';

create function private.guard_micro_project_places()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_places integer;
  v_accepted integer;
begin
  if new.status = 'accepted' and old.status <> 'accepted' then
    select mp.places into v_places from public.micro_projects mp where mp.id = old.project_id;
    select count(*) into v_accepted from public.applications a
      where a.project_id = old.project_id and a.status in ('accepted', 'completed');
    if v_accepted >= v_places then
      raise exception 'this project has no places left' using errcode = '23514';
    end if;
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_micro_project_places() from public, anon, authenticated;

create trigger applications_project_places_guard
  before update of status on public.applications
  for each row execute function private.guard_micro_project_places();

create function private.guard_micro_project_has_skills()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'open' and not exists (
    select 1 from public.micro_project_skills mps where mps.project_id = new.id
  ) then
    raise exception 'add at least one required skill before opening a project' using errcode = '23514';
  end if;
  return new;
end;
$$;
revoke execute on function private.guard_micro_project_has_skills() from public, anon, authenticated;

create trigger micro_projects_require_skills_when_open
  before insert or update of status on public.micro_projects
  for each row execute function private.guard_micro_project_has_skills();

create function private.guard_open_project_skill_removal()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (select 1 from public.micro_projects mp where mp.id = old.project_id and mp.status = 'open')
     and not exists (select 1 from public.micro_project_skills mps where mps.project_id = old.project_id) then
    raise exception 'an open project must keep at least one required skill' using errcode = '23514';
  end if;
  return old;
end;
$$;
revoke execute on function private.guard_open_project_skill_removal() from public, anon, authenticated;

create trigger micro_project_skills_keep_one_when_open
  after delete on public.micro_project_skills
  for each row execute function private.guard_open_project_skill_removal();

create function private.company_micro_project_report()
returns table (
  project_id uuid,
  project_title text,
  rating_count bigint,
  accepted_count bigint,
  finished_count bigint,
  verified_count bigint,
  average_rating numeric,
  revising_count bigint,
  awaiting_rating_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
  ) then
    raise exception 'only an active company may read its completion report' using errcode = '42501';
  end if;

  return query
  select mp.id, mp.title,
    count(distinct a.id) filter (where rated.latest_score is not null),
    count(distinct a.id) filter (where a.status in ('accepted', 'completed')),
    count(distinct a.id) filter (where a.status = 'completed'),
    count(distinct a.id) filter (where a.status = 'completed' and rated.passed),
    round(avg(rated.latest_score)::numeric, 1),
    count(distinct a.id) filter (where a.status = 'accepted' and rated.latest_score is not null and rated.latest_score < 3),
    count(distinct a.id) filter (where a.status = 'accepted' and (rated.latest_score is null or rated.latest_score >= 3))
  from public.micro_projects mp
  join public.mentors m on m.id = mp.owner_id
  join public.companies c on c.id = m.company_id and c.owner_id = (select auth.uid())
  left join public.applications a on a.project_id = mp.id
  left join lateral (
    select (
      select latest.verification_score from public.deliverables latest_d
      join public.ratings latest on latest.deliverable_id = latest_d.id
      where latest_d.application_id = a.id order by latest_d.attempt desc limit 1
    ) as latest_score,
    exists (
      select 1 from public.deliverables all_d join public.ratings all_ratings on all_ratings.deliverable_id = all_d.id
      where all_d.application_id = a.id and all_ratings.verification_score >= 3
    ) as passed
  ) rated on true
  group by mp.id, mp.title
  order by mp.created_at desc;
end;
$$;
revoke execute on function private.company_micro_project_report() from public, anon;
grant execute on function private.company_micro_project_report() to authenticated;

create function public.company_micro_project_report()
returns table (
  project_id uuid, project_title text, rating_count bigint, accepted_count bigint, finished_count bigint,
  verified_count bigint, average_rating numeric, revising_count bigint, awaiting_rating_count bigint
)
language sql
stable
security invoker
set search_path = ''
as $$ select * from private.company_micro_project_report(); $$;
revoke all on function public.company_micro_project_report() from public, anon;
grant execute on function public.company_micro_project_report() to authenticated;
