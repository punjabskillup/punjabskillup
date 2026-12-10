update storage.buckets
set
  file_size_limit = 8388608,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']::text[]
where id = 'course-thumbnails';

create or replace function public.get_course_review_readiness(p_course_id uuid)
returns table (
  details_ready boolean,
  thumbnail_ready boolean,
  price_ready boolean,
  published_lesson_count integer,
  lessons_ready boolean,
  is_ready boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  with readiness as (
    select
      length(trim(c.title)) > 0
        and length(trim(c.description)) > 0 as details_ready,
      (c.thumbnail_path is not null or c.thumbnail_url is not null)
        as thumbnail_ready,
      c.price_inr is not null and c.price_inr >= 0 as price_ready,
      (
        select count(*)::integer
        from public.lectures l
        where l.course_id = c.id
          and l.is_published
      ) as published_lesson_count
    from public.courses c
    where c.id = p_course_id
      and (
        public.is_admin()
        or public.can_access_course_content(c.id)
      )
  )
  select
    readiness.details_ready,
    readiness.thumbnail_ready,
    readiness.price_ready,
    readiness.published_lesson_count,
    readiness.published_lesson_count >= 3 as lessons_ready,
    readiness.details_ready and readiness.price_ready as is_ready
  from readiness;
$$;

create or replace function public.enforce_course_review_readiness()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.workflow_status in ('pending_review', 'published')
      or new.is_published
    then
      if length(trim(new.title)) = 0
        or length(trim(new.description)) = 0
        or new.price_inr is null
        or new.price_inr < 0
      then
        raise check_violation using
          message = 'Complete course details and price before review';
      end if;
    end if;
    return new;
  end if;

  if (
    new.workflow_status is distinct from old.workflow_status
    and new.workflow_status in ('pending_review', 'published')
  )
    or (
      new.is_published
      and not old.is_published
    )
  then
    if length(trim(new.title)) = 0
      or length(trim(new.description)) = 0
      or new.price_inr is null
      or new.price_inr < 0
    then
      raise check_violation using
        message = 'Complete course details and price before review';
    end if;
  end if;

  return new;
end;
$$;
