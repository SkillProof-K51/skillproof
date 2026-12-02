-- Module 3 (Azim) — AI Skill Challenges, PR A: challenges, their hidden answer keys, attempts, and
-- the one function that writes `practised` (AGENTS.md rule 7).
--
-- Who does what:
--   · Students read live challenges and their own attempts. They never write an attempt: the
--     `grade-attempt` Edge Function checks the answer on the server and records it with the
--     service role through public.record_attempt(). The app never sends a score (rule 2, 5).
--   · The answer keys (hidden tests, the reference query, the buggy line) live in their own table
--     that students cannot read at all.
--   · Admins add / edit / retire challenges (the portal page comes in PR B).
--
-- The numbers live in one place, public.challenge_rules(): a pass is a score >= 70, and a skill is
-- Practised after 3 *different* challenges in it are passed (Azim, 1 Dec: repeats count once).

create type public.challenge_kind as enum ('fix_bug', 'sql_live', 'explain_it');
create type public.challenge_status as enum ('draft', 'live', 'retired');

-- ─── the rules: one place for the pass mark and the passes to Practised ─────────────────────
create function public.challenge_rules()
returns table (pass_mark int, passes_to_practise int)
language sql
immutable
set search_path = ''
as $$
  select 70, 3;
$$;
comment on function public.challenge_rules() is 'Module 3''s numbers: the pass mark (0–100) and the different challenges a skill needs to become Practised.';

-- ─── challenges: what a student sees ─────────────────────────────────────────────────────────
-- mode says how the answer is checked:
--   run     Fix the bug in JavaScript — the student edits the code; hidden tests run it in a sandbox
--   pick    Fix the bug in any other language — tap the buggy line, then pick the fix from `options`
--   query   SQL live — the student writes a query; it runs on a throwaway SQLite database with the
--           challenge's tables and is compared with the reference query's rows
--   explain Explain it — graded by Gemini against a rubric (PR B)
create table public.challenges (
  id          text primary key check (id ~ '^[a-z0-9-]{2,60}$'),
  skill_id    text not null references public.skills (id) on delete restrict,
  kind        public.challenge_kind not null,
  mode        text not null check (mode in ('run', 'pick', 'query', 'explain')),
  language    text not null check (language ~ '^[a-z_]{2,20}$'),
  title       text not null check (char_length(title) between 1 and 120),
  task        text not null check (char_length(task) between 1 and 600),
  -- the code to fix or read; for SQL live, the tables the query runs on (shown, never the answer)
  code        text not null default '' check (char_length(code) <= 8000),
  -- pick: the fixes to choose from (2–4)
  options     jsonb not null default '[]'::jsonb check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) <= 4),
  minutes     smallint not null default 3 check (minutes between 1 and 30),
  status      public.challenge_status not null default 'draft',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint challenges_mode_fits_kind check (
    (kind = 'fix_bug' and mode in ('run', 'pick'))
    or (kind = 'sql_live' and mode = 'query' and language = 'sql')
    or (kind = 'explain_it' and mode = 'explain')
  ),
  constraint challenges_run_is_javascript check (mode <> 'run' or language = 'javascript'),
  constraint challenges_pick_has_options check (mode <> 'pick' or jsonb_array_length(options) >= 2)
);
comment on table public.challenges is 'Module 3: one challenge per row. Students read live ones; admins manage them. The answer key is in challenge_keys.';
create index challenges_skill_idx on public.challenges (skill_id) where status = 'live';

create trigger challenges_set_updated_at
  before update on public.challenges
  for each row execute function private.set_updated_at();

revoke all on table public.challenges from anon, authenticated;
grant select, insert, update, delete on public.challenges to authenticated;
grant all on public.challenges to service_role;

alter table public.challenges enable row level security;

create policy "challenges: students read live ones, admins read all"
  on public.challenges for select
  to authenticated
  using (status = 'live' or (select private.is_admin()));

create policy "challenges: admins add"
  on public.challenges for insert
  to authenticated
  with check ((select private.is_admin()));

create policy "challenges: admins edit"
  on public.challenges for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "challenges: admins delete"
  on public.challenges for delete
  to authenticated
  using ((select private.is_admin()));

-- ─── challenge_keys: the answer key, never shown to a student ───────────────────────────────
create table public.challenge_keys (
  challenge_id text primary key references public.challenges (id) on delete cascade,
  -- run: [{ "label": "Adds up three items", "expr": "total([{price:1},{price:2}])", "expect": 3 }]
  tests        jsonb not null default '[]'::jsonb check (jsonb_typeof(tests) = 'array'),
  -- query: the tables and rows (run first) and whether row order matters
  setup_sql    text not null default '' check (char_length(setup_sql) <= 20000),
  -- run: a fixed version of the code · query: the reference query (admins + db:check prove each challenge with it)
  solution     text not null default '' check (char_length(solution) <= 8000),
  ordered      boolean not null default false,
  -- pick: the buggy line (1-based) and the right fix (0-based index into challenges.options)
  bug_line     smallint check (bug_line >= 1),
  fix_option   smallint check (fix_option between 0 and 3),
  -- shown after a miss
  hint         text not null default '' check (char_length(hint) <= 400),
  updated_at   timestamptz not null default now()
);
comment on table public.challenge_keys is 'Module 3: each challenge''s hidden tests / reference query / right answer. Admins and the grader (service role) only.';

create trigger challenge_keys_set_updated_at
  before update on public.challenge_keys
  for each row execute function private.set_updated_at();

revoke all on table public.challenge_keys from anon, authenticated;
grant select, insert, update, delete on public.challenge_keys to authenticated;
grant all on public.challenge_keys to service_role;

alter table public.challenge_keys enable row level security;

create policy "challenge keys: admins only"
  on public.challenge_keys for all
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- ─── attempts: one row per graded answer ─────────────────────────────────────────────────────
create table public.attempts (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.student_profiles (id) on delete cascade,
  challenge_id text not null references public.challenges (id) on delete restrict,
  -- copied from the challenge when recorded, so a student's passes stay theirs if it is retired
  skill_id     text not null references public.skills (id) on delete restrict,
  answer       text not null check (char_length(answer) <= 20000),
  score        smallint not null check (score between 0 and 100),
  passed       boolean not null,
  -- [{ "label": "...", "passed": true, "detail": "..." }] — what the Result screen lists
  checks       jsonb not null default '[]'::jsonb check (jsonb_typeof(checks) = 'array'),
  -- { "kind": "hint" | "ai", "text": "..." }
  feedback     jsonb,
  created_at   timestamptz not null default now()
);
comment on table public.attempts is 'Module 3: every graded attempt. Written only by public.record_attempt() (service role); a student reads their own.';
create index attempts_student_idx on public.attempts (student_id, skill_id, challenge_id);

revoke all on table public.attempts from anon, authenticated;
grant select on public.attempts to authenticated;
grant all on public.attempts to service_role;

alter table public.attempts enable row level security;

create policy "attempts: the student reads own, admins read all"
  on public.attempts for select
  to authenticated
  using (student_id = (select auth.uid()) or (select private.is_admin()));

-- ─── the count: different challenges passed, per skill ───────────────────────────────────────
-- Used by record_attempt() (to decide Practised) and by the app (to show "2 of 3"), so both agree.
-- Invoker: a student calling it sees only their own attempts (RLS).
create function public.skill_passes(p_student uuid)
returns table (skill_id text, passed int)
language sql
stable
set search_path = ''
as $$
  select a.skill_id, count(distinct a.challenge_id)::int
  from public.attempts a
  where a.student_id = p_student and a.passed
  group by a.skill_id;
$$;

-- ─── record_attempt(): the only way an attempt is saved, and the only writer of `practised` ──
-- Called by the grade-attempt Edge Function with the service role, after it has checked the
-- answer itself. `passed` is decided here from the score, against challenge_rules().
create function public.record_attempt(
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
revoke execute on function public.record_attempt(uuid, text, text, int, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.record_attempt(uuid, text, text, int, jsonb, jsonb) to service_role;
comment on function public.record_attempt(uuid, text, text, int, jsonb, jsonb) is 'Module 3: saves a graded attempt and, after 3 different passed challenges in a skill, moves it to practised. Service role only (the grade-attempt Edge Function).';
