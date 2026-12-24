create table if not exists public.course_certificates (
  certificate_id text primary key
    check (certificate_id ~ '^PSU-[0-9]{4}-[A-F0-9]{8}$'),
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  student_name text not null check (length(trim(student_name)) > 0),
  course_title text not null check (length(trim(course_title)) > 0),
  issued_at timestamptz not null default now(),
  unique (user_id, course_id)
);

alter table public.course_certificates
  add column if not exists certificate_file_path text,
  add column if not exists certificate_file_name text,
  add column if not exists certificate_file_type text;

create index if not exists course_certificates_user_issued_at_idx
  on public.course_certificates (user_id, issued_at desc);

alter table public.course_certificates enable row level security;
revoke all on public.course_certificates from public, anon, authenticated;
grant select on public.course_certificates to authenticated;
grant all on public.course_certificates to service_role;

drop policy if exists "Learners can read their own certificates"
  on public.course_certificates;
create policy "Learners can read their own certificates"
  on public.course_certificates
  for select
  to authenticated
  using (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'course-certificate-files',
  'course-certificate-files',
  false,
  8388608,
  array['application/pdf', 'image/png', 'image/jpeg']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

grant select on public.courses, public.profiles to service_role;
