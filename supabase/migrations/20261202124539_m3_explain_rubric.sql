-- Module 3 (Azim, #25 PR B): Explain it is graded by AI against a rubric. Each Explain it answer key
-- gets 3–4 points the answer should make, with weights adding up to 100 (Azim, 2 Dec: rubric
-- lines met / not met, so every mark can be explained). Like the rest of challenge_keys, students
-- never read it; the grader (service role) does. `pnpm db:check` proves every live Explain it has
-- a full rubric.
alter table public.challenge_keys
  add column rubric jsonb not null default '[]'::jsonb
    check (jsonb_typeof(rubric) = 'array' and jsonb_array_length(rubric) <= 6);

comment on column public.challenge_keys.rubric is
  'explain: [{ "point": "Says the loop stops one item early", "weight": 40 }, …] — weights add up to 100. The AI marks each point met or not; the score is the sum of the met weights.';
