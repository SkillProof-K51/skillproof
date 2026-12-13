-- M4 fix: a company could never create or publish a project brief for one of its mentors.
--
-- In 20261205122430_m4_project_brief_and_company_report.sql both company rules end with
-- `m.id = owner_id`. Inside their subquery an unqualified owner_id binds to companies.owner_id
-- (the nearest table in the subquery that has the column), not to the micro_projects row, so the
-- rule read "this mentor is the company's owner" and was never true: every Publish on
-- Company › New micro-project failed with 42501 (found on the live project, 14 Dec).
--
-- Both rules now name micro_projects.owner_id. Publishing is limited to drafts, so a company still
-- can't change a project once it is open or closed (the rule the M4 db-checks already hold).

drop policy if exists "micro projects: company creates for own mentors" on public.micro_projects;
create policy "micro projects: company creates for own mentors"
  on public.micro_projects for insert to authenticated
  with check (exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = micro_projects.owner_id
  ));

drop policy if exists "micro projects: company publishes own mentors projects" on public.micro_projects;
create policy "micro projects: company publishes own mentors drafts"
  on public.micro_projects for update to authenticated
  using (status = 'draft' and exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = micro_projects.owner_id
  ))
  with check (status in ('draft', 'open') and exists (
    select 1 from public.profiles p
    join public.companies c on c.owner_id = p.id
    join public.mentors m on m.company_id = c.id
    where p.id = (select auth.uid()) and p.role = 'company' and p.status = 'active'
      and m.id = micro_projects.owner_id
  ));
