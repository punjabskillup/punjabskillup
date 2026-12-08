create table public.google_calendar_connections (
  user_id uuid primary key references auth.users (id) on delete cascade,
  google_email text not null,
  encrypted_refresh_token text not null,
  connected_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.google_calendar_connections enable row level security;
revoke all on public.google_calendar_connections from public, anon, authenticated;
grant all on public.google_calendar_connections to service_role;

create table public.live_classes (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete restrict,
  google_calendar_email text not null,
  calendar_event_id text not null unique,
  title text not null check (length(trim(title)) between 1 and 120),
  description text not null default '' check (length(description) <= 2000),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  time_zone text not null default 'Asia/Kolkata'
    check (length(time_zone) between 1 and 100),
  meet_url text not null check (meet_url ~* '^https://meet\.google\.com/[a-z0-9-]+$'),
  status text not null default 'scheduled'
    check (status in ('scheduled', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint live_classes_valid_time_range check (ends_at > starts_at)
);

create index live_classes_course_upcoming_idx
  on public.live_classes (course_id, starts_at)
  where status = 'scheduled';

alter table public.live_classes enable row level security;
revoke all on public.live_classes from public, anon, authenticated;
grant select, insert, update, delete on public.live_classes to authenticated;

create policy "Enrolled learners and course members can read scheduled classes"
  on public.live_classes
  for select
  to authenticated
  using (
    public.can_access_course_content(course_id)
    or exists (
      select 1
      from public.enrollments e
      join public.courses c on c.id = e.course_id
      where e.course_id = live_classes.course_id
        and e.user_id = (select auth.uid())
        and c.is_published
    )
  );

create policy "Course instructors can schedule live classes"
  on public.live_classes
  for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and public.can_edit_course_content(course_id)
  );

create policy "Course instructors can update live classes"
  on public.live_classes
  for update
  to authenticated
  using (public.can_edit_course_content(course_id))
  with check (public.can_edit_course_content(course_id));

create policy "Course instructors can cancel live classes"
  on public.live_classes
  for delete
  to authenticated
  using (public.can_edit_course_content(course_id));
