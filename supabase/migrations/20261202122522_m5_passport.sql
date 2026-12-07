-- Module 5 (Azim, #26 PR A): the Skill Passport for real — what proves each skill, which skills a
-- student shows, and the public link. Same pattern as the shared core: revoke the defaults →
-- grant exactly → RLS on → policies.
--
-- Picks (Azim, 2 Dec): evidence is a table its writers fill (M3 here, M4 when it rates a project);
-- a new skill is on the public passport until the student hides it; a link is the student's name
-- plus a random code, so it reads well on a CV but can't be guessed from a name.

-- ─── evidence_items: what proves a skill ─────────────────────────────────────────────────────
-- A passed challenge (M3, one row per challenge, its best score) or a rated project (M4: a mentor's
-- rating of a deliverable). Written only by those modules' database functions, never by the app.
create type public.evidence_source as enum ('challenge', 'project');

create table public.evidence_items (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.student_profiles (id) on delete cascade,
  skill_id     text not null references public.skills (id) on delete restrict,
  source       public.evidence_source not null,
  -- source = challenge
  challenge_id text references public.challenges (id) on delete restrict,
  score        smallint check (score between 0 and 100),
  -- source = project: the title is kept, so the evidence stays if the project is deleted
  project_id   uuid references public.micro_projects (id) on delete set null,
  title        text check (char_length(title) between 1 and 120),
  rating       smallint,
  out_of       smallint,
  link         text check (link ~ '^https://' and char_length(link) <= 500),
  earned_at    timestamptz not null default now(),
  unique (student_id, challenge_id),
  constraint evidence_fits_source check (
    (source = 'challenge' and challenge_id is not null and score is not null
      and project_id is null and title is null and rating is null and out_of is null)
    or
    (source = 'project' and challenge_id is null and score is null
      and title is not null and out_of between 1 and 10 and rating between 1 and out_of)
  )
);
comment on table public.evidence_items is 'Module 5: what proves a skill — a passed challenge (written by M3''s record_attempt) or a rated project (written by M4''s function). The student reads their own; the app never writes.';
create index evidence_items_student_idx on public.evidence_items (student_id, skill_id);

revoke all on table public.evidence_items from anon, authenticated;
grant select on public.evidence_items to authenticated;
grant all on public.evidence_items to service_role;

alter table public.evidence_items enable row level security;

create policy "evidence: the student reads own, admins read all"
  on public.evidence_items for select
  to authenticated
  using (student_id = (select auth.uid()) or (select private.is_admin()));

-- ─── skill_visibility: the skills a student hides (or shows) on the public passport ─────────
-- No row = shown (Azim's pick). The student adds, changes and removes their own rows.
create table public.skill_visibility (
  student_id uuid not null references public.student_profiles (id) on delete cascade,
  skill_id   text not null references public.skills (id) on delete cascade,
  shown      boolean not null,
  updated_at timestamptz not null default now(),
  primary key (student_id, skill_id)
);
comment on table public.skill_visibility is 'Module 5: a student''s choice to show or hide a skill on their public passport. No row = shown.';

create trigger skill_visibility_updated_at
  before update on public.skill_visibility
  for each row execute function private.set_updated_at();

revoke all on table public.skill_visibility from anon, authenticated;
grant select, delete on public.skill_visibility to authenticated;
grant insert (student_id, skill_id, shown) on public.skill_visibility to authenticated;
-- update names the key columns too: the app saves with an upsert, which sets every column it sends
-- (RLS still pins the row to its owner)
grant update (student_id, skill_id, shown) on public.skill_visibility to authenticated;
grant all on public.skill_visibility to service_role;

alter table public.skill_visibility enable row level security;

create policy "visibility: the student reads own, admins read all"
  on public.skill_visibility for select
  to authenticated
  using (student_id = (select auth.uid()) or (select private.is_admin()));
create policy "visibility: the student adds own"
  on public.skill_visibility for insert
  to authenticated
  with check (student_id = (select auth.uid()));
create policy "visibility: the student changes own"
  on public.skill_visibility for update
  to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()));
create policy "visibility: the student removes own"
  on public.skill_visibility for delete
  to authenticated
  using (student_id = (select auth.uid()));

-- ─── share_links: the public link, one per student ───────────────────────────────────────────
-- The database draws the slug (name + 6 random characters); the student can't choose it, so no
-- one can take a link that looks like someone else's. A new link = delete + insert
-- (renew_share_link() does both at once): the old link and its QR code stop working.
create table public.share_links (
  student_id uuid primary key references public.student_profiles (id) on delete cascade,
  slug       text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 48),
  is_public  boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
comment on table public.share_links is 'Module 5: a student''s public passport link. The slug is drawn by the database; is_public is the student''s switch (consent asked in the app).';

create trigger share_links_updated_at
  before update on public.share_links
  for each row execute function private.set_updated_at();

-- "Aina Sofea" → "aina-sofea-7k3q9m". Definer: it must see every slug to avoid a clash, and RLS
-- would hide other students' links.
create function private.set_share_slug()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_alphabet constant text := 'abcdefghjkmnpqrstuvwxyz23456789'; -- no 0/o, 1/l/i
  v_name text;
  v_bytes bytea;
  v_code text;
  v_try int := 0;
  v_i int;
begin
  select full_name into v_name from public.profiles where id = new.student_id;
  v_name := trim(both '-' from regexp_replace(lower(coalesce(v_name, '')), '[^a-z0-9]+', '-', 'g'));
  v_name := trim(both '-' from left(v_name, 30));
  if v_name = '' then v_name := 'student'; end if;

  loop
    v_bytes := uuid_send(gen_random_uuid());
    v_code := '';
    for v_i in 0..5 loop -- bytes 0–5 are random in a v4 uuid
      v_code := v_code || substr(v_alphabet, (get_byte(v_bytes, v_i) % 31) + 1, 1);
    end loop;
    new.slug := v_name || '-' || v_code;
    exit when not exists (select 1 from public.share_links where slug = new.slug);
    v_try := v_try + 1;
    if v_try >= 5 then
      raise exception 'could not draw a free link, try again' using errcode = '23505';
    end if;
  end loop;
  return new;
end;
$$;
revoke execute on function private.set_share_slug() from public, anon, authenticated;

create trigger share_links_slug
  before insert on public.share_links
  for each row execute function private.set_share_slug();

revoke all on table public.share_links from anon, authenticated;
grant select, delete on public.share_links to authenticated;
grant insert (student_id, is_public) on public.share_links to authenticated;
grant update (is_public) on public.share_links to authenticated;
grant all on public.share_links to service_role;

alter table public.share_links enable row level security;

create policy "links: the student reads own, admins read all"
  on public.share_links for select
  to authenticated
  using (student_id = (select auth.uid()) or (select private.is_admin()));
create policy "links: a student makes their own"
  on public.share_links for insert
  to authenticated
  with check (student_id = (select auth.uid()));
create policy "links: the student switches own"
  on public.share_links for update
  to authenticated
  using (student_id = (select auth.uid()))
  with check (student_id = (select auth.uid()));
create policy "links: the student deletes own"
  on public.share_links for delete
  to authenticated
  using (student_id = (select auth.uid()));

-- A new link for the signed-in student, keeping the public switch as it was. Invoker: RLS applies.
create function public.renew_share_link()
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_public boolean;
  v_slug text;
begin
  delete from public.share_links where student_id = (select auth.uid()) returning is_public into v_public;
  insert into public.share_links (student_id, is_public)
  values ((select auth.uid()), coalesce(v_public, false))
  returning slug into v_slug;
  return v_slug;
end;
$$;
revoke execute on function public.renew_share_link() from public, anon;
grant execute on function public.renew_share_link() to authenticated;

-- ─── passport_skills(): a student's proven skills and their evidence, in one place (rule 2) ───
-- Practised and Verified skills only, Verified first, newest first. `passed` counts different
-- challenges passed, `best` is the best of those scores; `projects` are the rated projects, newest
-- first. Invoker: a student sees only their own (RLS). public_passport() reuses it.
create function public.passport_skills(p_student uuid)
returns table (
  skill_id  text,
  skill     text,
  status    public.skill_status,
  shown     boolean,
  passed    int,
  best      int,
  projects  jsonb,
  proven_at timestamptz
)
language sql
stable
set search_path = ''
as $$
  select
    ss.skill_id,
    sk.name,
    ss.status,
    coalesce(v.shown, true),
    coalesce(ch.passed, 0),
    coalesce(ch.best, 0),
    coalesce(pr.projects, '[]'::jsonb),
    coalesce(ss.verified_at, ss.practised_at, ss.updated_at)
  from public.student_skills ss
  join public.skills sk on sk.id = ss.skill_id
  left join public.skill_visibility v on v.student_id = ss.student_id and v.skill_id = ss.skill_id
  left join lateral (
    select count(*)::int as passed, max(e.score)::int as best
    from public.evidence_items e
    where e.student_id = ss.student_id and e.skill_id = ss.skill_id and e.source = 'challenge'
  ) ch on true
  left join lateral (
    select jsonb_agg(
             jsonb_build_object('title', e.title, 'rating', e.rating, 'out_of', e.out_of, 'link', e.link)
             order by e.earned_at desc
           ) as projects
    from public.evidence_items e
    where e.student_id = ss.student_id and e.skill_id = ss.skill_id and e.source = 'project'
  ) pr on true
  where ss.student_id = p_student and ss.status in ('practised', 'verified')
  order by (ss.status = 'verified') desc, coalesce(ss.verified_at, ss.practised_at, ss.updated_at) desc, sk.name;
$$;
revoke execute on function public.passport_skills(uuid) from public, anon;
grant execute on function public.passport_skills(uuid) to authenticated, service_role;

-- ─── public_passport(): what a signed-out visitor sees at /p/<slug> ───────────────────────────
-- Only a public link, only an active student, only the skills they show. Nothing else leaves: no
-- id, no email, no hidden skill. null = no such public passport (the page says "not found").
-- Definer, so a visitor with no account can read it; everything it returns is chosen here.
create function public.public_passport(p_slug text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_student uuid;
  v_name text;
  v_role text;
begin
  select l.student_id, p.full_name, r.name
    into v_student, v_name, v_role
  from public.share_links l
  join public.profiles p on p.id = l.student_id and p.role = 'student' and p.status = 'active'
  join public.student_profiles sp on sp.id = l.student_id
  left join public.job_roles r on r.id = sp.job_role_id
  where l.slug = lower(trim(p_slug)) and l.is_public;

  if v_student is null then
    return null;
  end if;

  return jsonb_build_object(
    'name', v_name,
    'role', v_role,
    'skills', coalesce((
      select jsonb_agg(
               jsonb_build_object('skill', s.skill, 'status', s.status, 'passed', s.passed, 'best', s.best, 'projects', s.projects)
               order by (s.status = 'verified') desc, s.proven_at desc, s.skill
             )
      from public.passport_skills(v_student) s
      where s.shown
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.public_passport(text) from public;
grant execute on function public.public_passport(text) to anon, authenticated, service_role;
comment on function public.public_passport(text) is 'Module 5: a public passport by its link — name, target role and the shown skills with their evidence. null when the link is unknown or private.';

-- ─── M3 writes its evidence: record_attempt() adds one row per passed challenge ─────────────
-- Same function as 20261201065140_m3_challenges.sql, plus the evidence insert (a repeat pass keeps
-- the best score). Azim owns both modules.
create or replace function public.record_attempt(
  p_student uuid,
  p_challenge text,
  p_answer text,
  p_score int,
  p_checks jsonb,
  p_feedback jsonb default null
)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_rules record;
  v_skill text;
  v_passed boolean;
  v_id uuid;
  v_passes int;
  v_now_practised boolean := false;
  v_changed int;
begin
  select * into v_rules from public.challenge_rules();

  if not exists (select 1 from public.profiles where id = p_student and role = 'student' and status = 'active') then
    raise exception 'only an active student records attempts' using errcode = '42501';
  end if;
  select skill_id into v_skill from public.challenges where id = p_challenge and status = 'live';
  if v_skill is null then
    raise exception 'challenge % is not live', p_challenge using errcode = '22023';
  end if;
  if p_score is null or p_score not between 0 and 100 then
    raise exception 'a score is 0–100, got %', p_score using errcode = '22023';
  end if;

  v_passed := p_score >= v_rules.pass_mark;
  insert into public.attempts (student_id, challenge_id, skill_id, answer, score, passed, checks, feedback)
  values (p_student, p_challenge, v_skill, coalesce(p_answer, ''), p_score, v_passed, coalesce(p_checks, '[]'::jsonb), p_feedback)
  returning id into v_id;

  if v_passed then
    insert into public.evidence_items (student_id, skill_id, source, challenge_id, score)
    values (p_student, v_skill, 'challenge', p_challenge, p_score)
    on conflict (student_id, challenge_id) do update
      set score = greatest(public.evidence_items.score, excluded.score);
  end if;

  select coalesce((select s.passed from public.skill_passes(p_student) s where s.skill_id = v_skill), 0) into v_passes;

  if v_passed and v_passes >= v_rules.passes_to_practise then
    insert into public.student_skills (student_id, skill_id, status)
    values (p_student, v_skill, 'practised')
    on conflict (student_id, skill_id) do update
      set status = 'practised'
      where public.student_skills.status = 'not_yet';
    get diagnostics v_changed = row_count;
    v_now_practised := v_changed > 0;
  end if;

  return jsonb_build_object(
    'attempt_id', v_id,
    'skill_id', v_skill,
    'score', p_score,
    'passed', v_passed,
    'pass_mark', v_rules.pass_mark,
    'passes', least(v_passes, v_rules.passes_to_practise),
    'of', v_rules.passes_to_practise,
    'now_practised', v_now_practised
  );
end;
$$;

-- The passes made before this migration become evidence too (best score, first pass date).
insert into public.evidence_items (student_id, skill_id, source, challenge_id, score, earned_at)
select a.student_id, a.skill_id, 'challenge', a.challenge_id, max(a.score), min(a.created_at)
from public.attempts a
where a.passed
group by a.student_id, a.skill_id, a.challenge_id
on conflict (student_id, challenge_id) do nothing;
