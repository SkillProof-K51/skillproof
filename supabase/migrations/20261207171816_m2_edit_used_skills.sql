-- Self-reported skills can be edited. Existing owner-only RLS still governs the row.
grant update (used_skill_ids) on public.student_profiles to authenticated;

create function private.validate_used_skill_ids()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if cardinality(new.used_skill_ids) <> (
    select count(*)
    from public.skills s
    where s.id = any(new.used_skill_ids)
  ) then
    raise exception 'Choose each skill once from the skill catalogue.' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger student_profiles_validate_used_skill_ids
  before update of used_skill_ids on public.student_profiles
  for each row execute function private.validate_used_skill_ids();

revoke execute on function private.validate_used_skill_ids() from public, anon, authenticated;
