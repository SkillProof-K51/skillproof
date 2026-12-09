-- The faculty's real programmes (shared core, issue #27; owner Azim) replace the five placeholders
-- the seed has carried since the first build.
--
-- The list is FTMK's own undergraduate list (ftmk.utem.edu.my, read 10 Dec 2026): six programmes.
--   · The id is the programme code in lower case (bits), as the faculty writes it in capitals (BITS);
--     the portal shows it in capitals. The name is the short one in the degree's brackets, so the
--     app's Profile header and onboarding list keep their width.
--   · A student already on a placeholder moves to the programme it stood for: software → bits,
--     networking → bitc, media → bitm. 'security' and 'ai' have no programme at FTMK any more (both
--     moved to another faculty), so a student on one of those is left with no programme
--     (student_profiles.programme_id is "on delete set null") and picks again.
--   · Safe on a database that never had the placeholders (a fresh one): the renames, the move and the
--     delete then touch nothing. No table, grant or policy changes: programmes stays as the shared
--     core made it (everyone reads; only an admin adds, edits or deletes).
--   · Once applied, never edit this file: write the next migration (AGENTS.md rule 11).

-- programmes.name is unique, and three of the real names are the placeholders' names, so the
-- placeholders step aside first.
update public.programmes
   set name = name || ' (placeholder)'
 where id in ('software', 'networking', 'security', 'media', 'ai');

insert into public.programmes (id, name) values
  ('bita', 'Cloud Computing and Application'),
  ('bitc', 'Computer Networking'),
  ('bitd', 'Database Management'),
  ('bite', 'Game Technology'),
  ('bitm', 'Interactive Media'),
  ('bits', 'Software Development')
on conflict (id) do update set name = excluded.name;

update public.student_profiles
   set programme_id = case programme_id
         when 'software' then 'bits'
         when 'networking' then 'bitc'
         when 'media' then 'bitm'
       end
 where programme_id in ('software', 'networking', 'media');

delete from public.programmes
 where id in ('software', 'networking', 'security', 'media', 'ai');
