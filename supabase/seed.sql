-- seed.sql — demo content, so the app is not an empty shell.
--
-- WHY: every screen showed "0 learners · 0 courses · 0 opportunities", so no flow
-- could be exercised and nothing could be demonstrated.
--
-- BEFORE RUNNING: sign up at least one educator (and ideally a learner) through
-- the app, so the content has a real profile to belong to. Content is attributed
-- to the first educator found; without one the script does nothing and says so.
--
-- SAFE TO RE-RUN: every insert is guarded by a unique key or an existence check.

do $$
declare
  v_author  uuid;
  v_dept    uuid;
begin
  select p.id into v_author
  from public.profiles p
  join public.user_roles r on r.user_id = p.id
  where r.role in ('teacher', 'admin', 'owner')
  order by p.created_at
  limit 1;

  if v_author is null then
    raise notice 'seed: no educator account found — sign up as an educator, then run this again.';
    return;
  end if;

  -- ── departments ──────────────────────────────────────────────────────────
  insert into public.departments (name, code, description) values
    ('Computer Science', 'CSE', 'Software, systems and theory.'),
    ('Electronics', 'ECE', 'Circuits, signals and embedded systems.')
  on conflict (name) do nothing;

  select id into v_dept from public.departments where name = 'Computer Science';

  -- ── courses ──────────────────────────────────────────────────────────────
  insert into public.courses (department_id, title, code, description, objectives, academic_year, created_by) values
    (v_dept, 'Data Structures & Algorithms', 'CSE201',
     'Arrays to graphs, with the analysis that explains why the choice matters.',
     array['Analyse running time', 'Choose the right structure', 'Implement in TypeScript'],
     '2026-27', v_author),
    (v_dept, 'Database Systems', 'CSE204',
     'Relational modelling, SQL, transactions and the access rules that protect them.',
     array['Model a schema', 'Write correct joins', 'Reason about isolation'],
     '2026-27', v_author),
    (v_dept, 'Web Engineering', 'CSE310',
     'Building and shipping a real interface, from layout to deployment.',
     array['Structure a frontend', 'Handle failure states', 'Deploy'],
     '2026-27', v_author)
  on conflict (code) do nothing;

  -- ── events (Calendar) ────────────────────────────────────────────────────
  if not exists (select 1 from public.events where title = 'Tech Fest 2027') then
    insert into public.events (title, description, location, starts_at, ends_at, audience, created_by) values
      ('Tech Fest 2027', 'Two days of talks, demos and a 24-hour build.', 'Main auditorium',
       now() + interval '14 days', now() + interval '15 days', 'all', v_author),
      ('Project submission deadline', 'Final year projects are due by 11 PM.', 'Online',
       now() + interval '21 days', null, 'student', v_author),
      ('Workshop: React basics', 'Components, state and effects, hands on.', 'Lab 2',
       now() + interval '7 days', null, 'all', v_author);
  end if;

  -- ── opportunities ────────────────────────────────────────────────────────
  if not exists (select 1 from public.opportunities where title = 'Summer Internship — Backend') then
    insert into public.opportunities (posted_by, title, company, description, category, location, stipend, deadline, tags) values
      (v_author, 'Summer Internship — Backend', 'Nimbus Systems',
       'Twelve weeks on the payments team. Node and Postgres.', 'internship',
       'Bengaluru (hybrid)', '₹40,000 / month', current_date + 30, array['backend', 'node', 'sql']),
      (v_author, 'Open Source Contribution Sprint', 'Campus OSS Club',
       'A weekend pairing on beginner-friendly issues.', 'hackathon',
       'Online', 'Unpaid', current_date + 12, array['open-source', 'beginner']),
      (v_author, 'Research Assistant — NLP', 'Department of Computer Science',
       'Support an ongoing study on regional-language models.', 'research',
       'On campus', 'Stipend as per institute norms', current_date + 45, array['nlp', 'research']);
  end if;

  raise notice 'seed: content ready (courses, events, opportunities).';
end $$;
