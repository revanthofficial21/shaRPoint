-- 0009_events.sql
--
-- Campus events, and the calendar that shows them.
--
-- The design reference treats "Events & Calendar" as a first-class feature, but
-- there was no table behind it. This adds one, with the same access model as the
-- rest of the schema: readable by the audience it is addressed to, writable only
-- by staff, enforced in Postgres rather than by hiding buttons.
--
-- Safe to run more than once.

create table if not exists public.events (
  id           uuid primary key default gen_random_uuid(),
  title        text not null,
  description  text,
  location     text,
  starts_at    timestamptz not null,
  ends_at      timestamptz,
  audience     text not null default 'all',
  is_published boolean not null default true,
  created_by   uuid not null references auth.users (id) on delete cascade,
  created_at   timestamptz not null default now(),

  constraint events_title_length check (char_length(btrim(title)) between 3 and 160),
  constraint events_description_length check (
    description is null or char_length(description) <= 2000
  ),
  constraint events_location_length check (
    location is null or char_length(location) <= 160
  ),
  constraint events_audience check (audience in ('all', 'student', 'teacher')),
  constraint events_end_after_start check (ends_at is null or ends_at >= starts_at)
);

create index if not exists events_starts_at_idx on public.events (starts_at);

alter table public.events enable row level security;

-- ── read ────────────────────────────────────────────────────────────────────
-- A published event is visible to the audience it names. Staff see everything
-- published; an unpublished draft is visible only to whoever wrote it.
drop policy if exists "events readable by audience" on public.events;
create policy "events readable by audience" on public.events
  for select to authenticated
  using (
    created_by = auth.uid()
    or (
      is_published
      and (
        audience = 'all'
        or public.is_admin()
        or public.has_role(auth.uid(), audience::public.app_role)
      )
    )
  );

-- ── write ───────────────────────────────────────────────────────────────────
drop policy if exists "staff create events" on public.events;
create policy "staff create events" on public.events
  for insert to authenticated
  with check (
    created_by = auth.uid()
    and (public.is_admin() or public.has_role(auth.uid(), 'teacher'))
  );

drop policy if exists "creator or admin updates events" on public.events;
create policy "creator or admin updates events" on public.events
  for update to authenticated
  using (public.is_admin() or created_by = auth.uid())
  with check (public.is_admin() or created_by = auth.uid());

drop policy if exists "creator or admin deletes events" on public.events;
create policy "creator or admin deletes events" on public.events
  for delete to authenticated
  using (public.is_admin() or created_by = auth.uid());

-- ── realtime ────────────────────────────────────────────────────────────────
-- Same idempotent pattern as 0007: adding a table twice must not abort the
-- migration.
do $$
begin
  begin
    alter publication supabase_realtime add table public.events;
  exception
    when duplicate_object then null;
    when undefined_object then null;
  end;
end $$;
