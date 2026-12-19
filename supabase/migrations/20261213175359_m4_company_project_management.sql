-- Companies manage the briefs they create: edit or remove drafts, and close
-- published projects to new applications. Mentors continue to manage students.

grant update (owner_id) on public.micro_projects to authenticated;

create policy "micro projects: company edits own drafts"
  on public.micro_projects for update to authenticated
  using (status = 'draft' and exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = micro_projects.owner_id
  ))
  with check (status = 'draft' and exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = micro_projects.owner_id
  ));

create policy "micro projects: company closes own open projects"
  on public.micro_projects for update to authenticated
  using (status = 'open' and exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = micro_projects.owner_id
  ))
  with check (status = 'closed' and exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = micro_projects.owner_id
  ));

create or replace function private.keep_company_closure_status_only()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'company'
  ) and old.status = 'open' then
    if new.status <> 'closed'
      or (new.owner_id, new.title, new.summary, new.description, new.places, new.duration_weeks, new.deliverables, new.rubric)
        is distinct from
         (old.owner_id, old.title, old.summary, old.description, old.places, old.duration_weeks, old.deliverables, old.rubric)
    then
      raise exception 'A company may only close an open project to new applications.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.keep_company_closure_status_only() from public, anon, authenticated;

create trigger micro_projects_company_closure_status_only
  before update on public.micro_projects
  for each row execute function private.keep_company_closure_status_only();

create policy "micro projects: company deletes own drafts"
  on public.micro_projects for delete to authenticated
  using (status = 'draft' and exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = micro_projects.owner_id
  ));
