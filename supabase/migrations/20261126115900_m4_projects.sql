-- Module 4: mentor-owned micro-projects and student-owned applications.
-- This migration is a draft for shared-core review. Do not apply it to the shared Supabase project
-- until Azim approves the schema.

create table public.micro_projects (
  id                  uuid primary key default gen_random_uuid(),
  owner_id            uuid not null references public.mentors (id) on delete cascade,
  title               text not null check (char_length(title) between 1 and 120),
  summary             text not null check (char_length(summary) between 1 and 240),
  description         text not null default '' check (char_length(description) <= 4000),
  status              text not null default 'draft' check (status in ('draft', 'open', 'closed')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
comment on table public.micro_projects is 'Mentor-owned micro-projects. Students can discover open projects; only the owning mentor manages them.';

-- The skills a project needs, one row each. The foreign key keeps every id real, and
-- on delete restrict stops M1 deleting a skill that a project still needs.
create table public.micro_project_skills (
  project_id  uuid not null references public.micro_projects (id) on delete cascade,
  skill_id    text not null references public.skills (id) on delete restrict,
  primary key (project_id, skill_id)
);
comment on table public.micro_project_skills is 'Skills a micro-project requires. Readable with the project; only its mentor changes them.';

create table public.applications (
  id          uuid primary key default gen_random_uuid(),
  owner_id    uuid not null references public.student_profiles (id) on delete cascade,
  project_id  uuid not null references public.micro_projects (id) on delete cascade,
  status      text not null default 'applied' check (status in ('applied', 'accepted', 'rejected', 'withdrawn', 'completed')),
  message     text not null default '' check (char_length(message) <= 2000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (owner_id, project_id)
);
comment on table public.applications is 'Student-owned applications to micro-projects. Students see their own; mentors see applications to their projects.';

create index micro_projects_owner_status_idx on public.micro_projects (owner_id, status);
create index applications_project_status_idx on public.applications (project_id, status);

create trigger micro_projects_updated_at
  before update on public.micro_projects
  for each row execute function private.set_updated_at();

create trigger applications_updated_at
  before update on public.applications
  for each row execute function private.set_updated_at();

revoke all on table public.micro_projects, public.micro_project_skills, public.applications from anon, authenticated;
grant select on public.micro_projects to authenticated;
grant insert (id, owner_id, title, summary, description, status),
  update (title, summary, description, status) on public.micro_projects to authenticated;
grant delete on public.micro_projects to authenticated;
grant select, insert (project_id, skill_id), delete on public.micro_project_skills to authenticated;
grant select on public.applications to authenticated;
grant insert (id, owner_id, project_id, message) on public.applications to authenticated;
grant update (status) on public.applications to authenticated;
grant all on public.micro_projects, public.micro_project_skills, public.applications to service_role;

alter table public.micro_projects enable row level security;
alter table public.micro_project_skills enable row level security;
alter table public.applications enable row level security;

create policy "micro projects: students read open and mentors read own"
  on public.micro_projects for select
  to authenticated
  using (
    (status = 'open' and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'student' and p.status = 'active'
    ))
    or (owner_id = (select auth.uid()) and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'mentor' and p.status = 'active'
    ))
    or exists (
      select 1
      from public.mentors m
      join public.companies c on c.id = m.company_id
      join public.profiles p on p.id = c.owner_id
      where m.id = micro_projects.owner_id
        and c.owner_id = (select auth.uid())
        and p.role = 'company' and p.status = 'active'
    )
    or (select private.is_admin())
  );

create policy "micro projects: active mentor creates own"
  on public.micro_projects for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'mentor' and p.status = 'active'
    )
  );

create policy "micro projects: owning mentor edits own"
  on public.micro_projects for update
  to authenticated
  using (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'mentor' and p.status = 'active'
    )
  )
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'mentor' and p.status = 'active'
    )
  );

create policy "micro projects: owning mentor deletes own"
  on public.micro_projects for delete
  to authenticated
  using (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'mentor' and p.status = 'active'
    )
  );

create policy "project skills: read with the project"
  on public.micro_project_skills for select
  to authenticated
  using (exists (select 1 from public.micro_projects mp where mp.id = project_id));

create policy "project skills: owning mentor adds"
  on public.micro_project_skills for insert
  to authenticated
  with check (exists (
    select 1 from public.micro_projects mp
    where mp.id = project_id and mp.owner_id = (select auth.uid())
  ));

create policy "project skills: owning mentor removes"
  on public.micro_project_skills for delete
  to authenticated
  using (exists (
    select 1 from public.micro_projects mp
    where mp.id = project_id and mp.owner_id = (select auth.uid())
  ));

create policy "applications: student or owning mentor reads"
  on public.applications for select
  to authenticated
  using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from public.micro_projects mp
      where mp.id = project_id and mp.owner_id = (select auth.uid())
    )
    or exists (
      select 1
      from public.micro_projects mp
      join public.mentors m on m.id = mp.owner_id
      join public.companies c on c.id = m.company_id
      join public.profiles p on p.id = c.owner_id
      where mp.id = applications.project_id
        and c.owner_id = (select auth.uid())
        and p.role = 'company' and p.status = 'active'
    )
    or (select private.is_admin())
  );

create policy "applications: eligible student applies to open project"
  on public.applications for insert
  to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'student' and p.status = 'active'
    )
    and exists (
      select 1 from public.micro_projects mp
      where mp.id = project_id
        and mp.status = 'open'
        and not exists (
          select 1 from public.micro_project_skills mps
          where mps.project_id = mp.id
            and not exists (
              select 1 from public.student_skills ss
              where ss.student_id = (select auth.uid())
                and ss.skill_id = mps.skill_id
                and ss.status in ('practised', 'verified')
            )
        )
    )
  );

create policy "applications: owning mentor updates status"
  on public.applications for update
  to authenticated
  using (exists (
    select 1 from public.micro_projects mp
    where mp.id = project_id and mp.owner_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.micro_projects mp
    where mp.id = project_id and mp.owner_id = (select auth.uid())
  ));
