alter table public.courses
  add column duration_label text,
  add column medium text,
  add column batch_start_date date;

drop function public.get_published_course_catalog();

create function public.get_published_course_catalog()
returns table (
  id uuid,
  slug text,
  title text,
  description text,
  price_inr integer,
  thumbnail_url text,
  thumbnail_path text,
  created_at timestamptz,
  duration_label text,
  medium text,
  batch_start_date date
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.slug,
    c.title,
    c.description,
    c.price_inr,
    c.thumbnail_url,
    c.thumbnail_path,
    c.created_at,
    c.duration_label,
    c.medium,
    c.batch_start_date
  from public.courses c
  where c.is_published
  order by c.created_at desc;
$$;

revoke all on function public.get_published_course_catalog() from public;
grant execute on function public.get_published_course_catalog() to anon, authenticated;
