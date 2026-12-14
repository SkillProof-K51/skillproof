-- Demo catalogue for the shared core. Safe to run again (existing rows are left alone).
-- Weights come from Module 1's job-ad sample (20 ads per role, 26 Nov); how each one is worked out is
-- in migrations/20261126170210_catalogue_from_job_ads.sql. Still a placeholder, marked so nobody
-- mistakes it for a finding:
--   · course map: a draft from four FTMK course outlines (docs/research/m1-course-map-notes-2026-12-02.md),
--     not yet confirmed by the course owners.
-- No people here: test accounts are fictional (our persona is Aina Sofea) and are made by signing up.

-- FTMK's six undergraduate programmes (migrations/20261209171405_real_programmes.sql): the id is the
-- programme code, the name the short one in the degree's brackets.
insert into public.programmes (id, name) values
  ('bita', 'Cloud Computing and Application'),
  ('bitc', 'Computer Networking'),
  ('bitd', 'Database Management'),
  ('bite', 'Game Technology'),
  ('bitm', 'Interactive Media'),
  ('bits', 'Software Development')
on conflict (id) do nothing;

insert into public.skills (id, name) values
  ('html_css', 'HTML and CSS'),
  ('javascript', 'JavaScript'),
  ('typescript', 'TypeScript'),
  ('react', 'React'),
  ('nodejs', 'Node.js'),
  ('git', 'Git'),
  ('sql', 'SQL'),
  ('python', 'Python'),
  ('data_vis', 'Data visualisation'),
  ('testing', 'Testing'),
  ('php', 'PHP'),
  ('rest_api', 'REST APIs'),
  ('react_native', 'React Native'),
  ('excel', 'Excel'),
  ('test_automation', 'Test automation')
on conflict (id) do nothing;

insert into public.job_roles (id, name, description) values
  ('web', 'Web Developer', 'Front end, back end, or both'),
  ('data', 'Data Analyst', 'Queries, numbers and charts'),
  ('mobile', 'Mobile Developer', 'Apps for phones'),
  ('qa', 'QA Engineer', 'Testing that software works')
on conflict (id) do nothing;

-- position = order on the roadmap; weight = share of Readiness % from the job-ad counts (each role sums to 100)
insert into public.job_role_skills (job_role_id, skill_id, position, weight) values
  ('web', 'html_css', 1, 25), ('web', 'javascript', 2, 20), ('web', 'sql', 3, 15),
  ('web', 'php', 4, 15), ('web', 'rest_api', 5, 17), ('web', 'react', 6, 8),
  ('data', 'excel', 1, 24), ('data', 'sql', 2, 25), ('data', 'data_vis', 3, 35), ('data', 'python', 4, 16),
  ('mobile', 'git', 1, 25), ('mobile', 'react_native', 2, 20), ('mobile', 'rest_api', 3, 35), ('mobile', 'testing', 4, 20),
  ('qa', 'testing', 1, 32), ('qa', 'sql', 2, 13), ('qa', 'javascript', 3, 8),
  ('qa', 'test_automation', 4, 26), ('qa', 'rest_api', 5, 21)
on conflict (job_role_id, skill_id) do nothing;

-- Module 1's four-course sample (issue #23), one per role: Web, Data, Mobile, QA. The codes come from
-- the FTMK guidebook and the teaching plans' file names, not from the schedules themselves.
insert into public.courses (code, name) values
  ('BITM2113', 'Web Application Development'),
  ('BITP3363', 'Data Warehousing and Business Intelligence'),
  ('BITP3453', 'Mobile Application Development'),
  ('BITP3253', 'Software Verification and Validation')
on conflict (code) do nothing;

-- What each course teaches: only what its synopsis or schedule names (the research sheet's
-- "Documented" rows), so the gap report never counts a guess. Left out until a course owner confirms:
-- BITM2113 SQL (the synopsis names a MySQL server), BITP3453 SQL (SQLite and MySQL are named) and
-- BITP3253 test automation (the plan says test scripts, run with tools or by hand).
insert into public.course_skills (course_code, skill_id) values
  ('BITM2113', 'html_css'), ('BITM2113', 'javascript'), ('BITM2113', 'php'),
  ('BITP3363', 'sql'), ('BITP3363', 'data_vis'),
  ('BITP3453', 'rest_api'), ('BITP3453', 'testing'),
  ('BITP3253', 'testing')
on conflict (course_code, skill_id) do nothing;
