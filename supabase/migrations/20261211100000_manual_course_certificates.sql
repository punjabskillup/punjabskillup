create table public.course_certificates (
  certificate_id text primary key
    check (certificate_id ~ '^PSU-[0-9]{4}-[A-F0-9]{8}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  student_name text not null check (length(trim(student_name)) > 0),
  course_title text not null check (length(trim(course_title)) > 0),
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create index course_certificates_user_issued_at_idx
  on public.course_certificates (user_id, issued_at desc);

alter table public.course_certificates enable row level security;
revoke all on public.course_certificates from anon, authenticated;
grant select on public.course_certificates to authenticated;
grant all on public.course_certificates to service_role;

create policy "Learners can read their own certificates"
  on public.course_certificates
  for select
  to authenticated
  using (user_id = (select auth.uid()));
