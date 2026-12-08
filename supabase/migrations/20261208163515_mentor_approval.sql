-- A mentor now waits for the admin, like a company or a coordinator (Dr. Farah, 3 Dec meeting).
-- Before: a mentor who typed an approved company's join code was active at once. A join code can
-- be passed on, so the code alone proved nothing about who was signing up. Now the code only links
-- the mentor to the company; an admin approves the account on the portal's Approvals page.
--
-- This re-creates private.handle_new_user() (last defined in 20261201064630_aim_at_sign_up.sql)
-- with one change: only a student starts 'active'; a mentor starts 'pending'.
--
-- Nothing else is needed in the database:
--   * only an active admin may change profiles.status (20261027201000_portal_accounts.sql);
--   * every Module 4 policy already asks for role = 'mentor' and status = 'active', so a waiting
--     mentor can't create a project, see applications or rate a hand-in.
-- Mentors who joined before this migration keep the status they have (active).

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role public.user_role;
  v_name text := left(trim(coalesce(v_meta ->> 'full_name', '')), 80);
  v_used jsonb := case when jsonb_typeof(v_meta -> 'used_skill_ids') = 'array' then v_meta -> 'used_skill_ids' else '[]'::jsonb end;
  v_code text := upper(regexp_replace(coalesce(v_meta ->> 'join_code', ''), '[^A-Za-z0-9]', '', 'g'));
  v_company uuid;
  v_website text := nullif(trim(coalesce(v_meta ->> 'website', '')), '');
begin
  v_role := case coalesce(v_meta ->> 'role', 'student')
    when 'student' then 'student'::public.user_role
    when 'company' then 'company'::public.user_role
    when 'mentor' then 'mentor'::public.user_role
    when 'coordinator' then 'coordinator'::public.user_role
  end;
  if v_role is null then
    raise exception 'sign-up cannot choose the role %', v_meta ->> 'role' using errcode = '42501';
  end if;
  if v_name = '' then v_name := left(nullif(split_part(coalesce(new.email, ''), '@', 1), ''), 80); end if;

  if v_role = 'mentor' then
    select c.id into v_company
    from public.companies c join public.profiles o on o.id = c.owner_id
    where char_length(v_code) = 8 and c.join_code = left(v_code, 4) || '-' || right(v_code, 4) and o.status = 'active';
    if v_company is null then
      raise exception 'that join code isn''t valid' using errcode = '22023';
    end if;
  end if;

  insert into public.profiles (id, role, status, full_name, email)
  values (
    new.id, v_role,
    case when v_role = 'student' then 'active' else 'pending' end::public.account_status,
    coalesce(v_name, 'New user'), new.email
  );

  if v_role = 'student' then
    insert into public.student_profiles (id, job_role_id, programme_id, year, used_skill_ids, aim)
    values (
      new.id,
      (select id from public.job_roles where id = v_meta ->> 'job_role_id'),
      (select id from public.programmes where id = v_meta ->> 'programme_id'),
      case when v_meta ->> 'year' ~ '^[1-4]$' then (v_meta ->> 'year')::smallint end,
      array(select s.id from public.skills s where s.id in (select jsonb_array_elements_text(v_used)) order by s.id),
      case when v_meta ->> 'aim' in ('internship', 'first_job', 'freelance') then v_meta ->> 'aim' end
    );
  elsif v_role = 'company' then
    insert into public.companies (owner_id, name, ssm_no, website)
    values (
      new.id,
      left(trim(coalesce(nullif(v_meta ->> 'company_name', ''), v_name, '')), 120),
      upper(regexp_replace(coalesce(v_meta ->> 'ssm_no', ''), '[[:space:]]', '', 'g')),
      case when v_website is null or v_website ~* '^https?://' then v_website else 'https://' || v_website end
    );
  elsif v_role = 'mentor' then
    insert into public.mentors (id, company_id, job_title)
    values (new.id, v_company, left(trim(coalesce(v_meta ->> 'job_title', '')), 80));
  elsif v_role = 'coordinator' then
    insert into public.coordinators (id, faculty)
    values (new.id, left(trim(coalesce(v_meta ->> 'faculty', '')), 120));
  end if;
  return new;
end;
$$;
revoke execute on function private.handle_new_user() from public, anon, authenticated;
