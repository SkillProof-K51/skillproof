create table public.saved_matches (
  owner_id uuid not null references public.student_profiles (id) on delete cascade,
  project_id uuid not null references public.micro_projects (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, project_id)
);

create index saved_matches_project_idx on public.saved_matches (project_id);
alter table public.saved_matches enable row level security;

revoke all on public.saved_matches from anon, authenticated;
grant select, insert (owner_id, project_id), delete on public.saved_matches to authenticated;
grant all on public.saved_matches to service_role;

create policy "saved matches: owner reads"
  on public.saved_matches for select to authenticated
  using (owner_id = (select auth.uid()));

create policy "saved matches: owner saves open project"
  on public.saved_matches for insert to authenticated
  with check (
    owner_id = (select auth.uid())
    and exists (select 1 from public.micro_projects p where p.id = project_id and p.status = 'open')
  );

create policy "saved matches: owner removes"
  on public.saved_matches for delete to authenticated
  using (owner_id = (select auth.uid()));
