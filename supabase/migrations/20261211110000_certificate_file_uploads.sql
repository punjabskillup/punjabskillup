alter table public.course_certificates
  add column certificate_file_path text,
  add column certificate_file_name text,
  add column certificate_file_type text;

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
