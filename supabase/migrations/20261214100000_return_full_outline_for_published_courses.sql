-- A published course's public page should show its full curriculum. Lesson
-- publication controls access to lesson content; the outline RPC exposes only
-- lesson metadata and can safely include draft lesson titles.
create or replace function public.get_published_course_outline(
  p_course_id uuid
)
returns table (
  chapter_id uuid,
  chapter_title text,
  chapter_position integer,
  lesson_id uuid,
  lesson_title text,
  lesson_type text,
  lesson_position integer,
  duration_seconds integer,
  is_free_preview boolean,
  is_published boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    ch.id,
    ch.title,
    ch.position,
    l.id,
    l.title,
    l.lesson_type,
    l.position,
    l.duration_seconds,
    coalesce(l.is_free, false),
    coalesce(l.is_published, false)
  from public.courses c
  join public.chapters ch on ch.course_id = c.id
  left join public.lectures l on l.chapter_id = ch.id
  where c.id = p_course_id
    and c.is_published
  order by ch.position, l.position nulls first;
$$;

revoke all on function public.get_published_course_outline(uuid)
  from public;
grant execute on function public.get_published_course_outline(uuid)
  to anon, authenticated;
