create function public.get_published_course_live_classes(p_course_id uuid)
returns table (
  id uuid,
  title text,
  description text,
  starts_at timestamptz,
  ends_at timestamptz,
  time_zone text,
  status text,
  meet_url text,
  is_upcoming boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    lc.id,
    lc.title,
    case
      when public.can_access_course_content(c.id)
        or exists (
          select 1
          from public.enrollments e
          where e.course_id = c.id
            and e.user_id = (select auth.uid())
        )
      then lc.description
      else ''
    end,
    lc.starts_at,
    lc.ends_at,
    lc.time_zone,
    lc.status,
    case
      when (
        public.can_access_course_content(c.id)
        or exists (
          select 1
          from public.enrollments e
          where e.course_id = c.id
            and e.user_id = (select auth.uid())
        )
      )
        and lc.status = 'scheduled'
        and lc.starts_at >= now()
      then lc.meet_url
      else null
    end,
    lc.status = 'scheduled' and lc.starts_at >= now()
  from public.live_classes lc
  join public.courses c on c.id = lc.course_id
  where c.id = p_course_id
    and c.is_published
  order by lc.starts_at desc;
$$;

revoke all on function public.get_published_course_live_classes(uuid)
  from public;
grant execute on function public.get_published_course_live_classes(uuid)
  to anon, authenticated;
