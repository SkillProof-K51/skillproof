-- M4 PR B: let students keep reading projects they applied to and show only the
-- mentor/company contact fields needed by the student project experience.

create function private.can_read_m4_project(p_project_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'student' and p.status = 'active'
  ) and exists (
    select 1 from public.micro_projects mp
    where mp.id = p_project_id
      and (mp.status = 'open' or exists (
        select 1 from public.applications a
        where a.project_id = mp.id and a.owner_id = (select auth.uid())
      ))
  );
$$;
revoke execute on function private.can_read_m4_project(uuid) from public, anon;
grant execute on function private.can_read_m4_project(uuid) to authenticated;

create policy "micro projects: students read projects they applied to"
  on public.micro_projects for select to authenticated
  using ((select private.can_read_m4_project(id)));

create function private.m4_project_contact(p_project_id uuid)
returns table (mentor_name text, mentor_job_title text, company_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select p.full_name, m.job_title, c.name
  from public.micro_projects mp
  join public.mentors m on m.id = mp.owner_id
  join public.profiles p on p.id = m.id
  join public.companies c on c.id = m.company_id
  where mp.id = p_project_id
    and (select private.can_read_m4_project(mp.id));
$$;
revoke execute on function private.m4_project_contact(uuid) from public, anon;
grant execute on function private.m4_project_contact(uuid) to authenticated;

-- Public RPC stays invoker-only; the private implementation limits the returned fields.
create function public.m4_project_contact(p_project_id uuid)
returns table (mentor_name text, mentor_job_title text, company_name text)
language sql
stable
security invoker
set search_path = ''
as $$
  select * from private.m4_project_contact(p_project_id);
$$;
revoke all on function public.m4_project_contact(uuid) from public, anon;
grant execute on function public.m4_project_contact(uuid) to authenticated;
