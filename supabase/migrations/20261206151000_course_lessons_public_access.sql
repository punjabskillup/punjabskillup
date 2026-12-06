alter table public.lectures
  alter column video_provider drop not null,
  alter column video_ref drop not null,
  add column description text not null default '',
  add column lesson_type text not null default 'video',
  add column text_content text,
  add column material_url text,
  add constraint lectures_lesson_type_check
    check (lesson_type in ('video', 'text', 'quiz', 'assignment', 'material')),
  add constraint lectures_lesson_video_fields_check
    check (
      (lesson_type = 'video' and video_provider is not null and video_ref is not null)
      or (
        lesson_type <> 'video'
        and video_provider is null
        and video_ref is null
      )
    ),
  add constraint lectures_lesson_text_content_check
    check (lesson_type = 'text' or text_content is null),
  add constraint lectures_lesson_material_url_check
    check (
      lesson_type = 'material'
      or material_url is null
    ),
  add constraint lectures_material_url_protocol_check
    check (
      material_url is null
      or material_url ~* '^https?://[^[:space:]]+$'
    ),
  add constraint lectures_published_content_check
    check (
      not is_published
      or case lesson_type
        when 'video' then video_ref is not null
        when 'text' then nullif(trim(text_content), '') is not null
        when 'material' then material_url is not null
        else true
      end
    );

create function public.get_course_review_readiness(p_course_id uuid)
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
    readiness.details_ready
      and readiness.thumbnail_ready
      and readiness.price_ready
      and readiness.published_lesson_count >= 3 as is_ready
  from readiness;
$$;

revoke all on function public.get_course_review_readiness(uuid)
  from public, anon;
grant execute on function public.get_course_review_readiness(uuid)
  to authenticated;

create function public.enforce_course_review_readiness()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_published_lesson_count integer;
begin
  if tg_op = 'INSERT' then
    if new.workflow_status in ('pending_review', 'published')
      or new.is_published
    then
      raise check_violation using
        message = 'Create courses as drafts before submitting for review';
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
    select count(*)::integer
    into v_published_lesson_count
    from public.lectures l
    where l.course_id = new.id
      and l.is_published;

    if length(trim(new.title)) = 0
      or length(trim(new.description)) = 0
      or (new.thumbnail_path is null and new.thumbnail_url is null)
      or new.price_inr is null
      or new.price_inr < 0
      or v_published_lesson_count < 3
    then
      raise check_violation using
        message = 'Complete course details, thumbnail, price, and three published lessons before review';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_course_review_readiness()
  from public, anon, authenticated;

create trigger courses_enforce_review_readiness
  before insert or update on public.courses
  for each row execute function public.enforce_course_review_readiness();

create or replace function public.get_published_course_detail(
  p_identifier text
)
returns table (
  id uuid,
  slug text,
  title text,
  description text,
  price_inr integer,
  thumbnail_url text,
  thumbnail_path text,
  chapter_count bigint,
  lesson_count bigint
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
    count(distinct ch.id) as chapter_count,
    count(distinct l.id) filter (where l.is_published) as lesson_count
  from public.courses c
  left join public.chapters ch on ch.course_id = c.id
  left join public.lectures l on l.course_id = c.id
  where c.is_published
    and (
      c.id::text = p_identifier
      or c.slug = p_identifier
    )
  group by c.id;
$$;

revoke all on function public.get_published_course_detail(text)
  from public;
grant execute on function public.get_published_course_detail(text)
  to anon, authenticated;

create function public.get_published_course_catalog()
returns table (
  id uuid,
  slug text,
  title text,
  description text,
  price_inr integer,
  thumbnail_url text,
  thumbnail_path text,
  created_at timestamptz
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
    c.created_at
  from public.courses c
  where c.is_published
  order by c.created_at desc;
$$;

revoke all on function public.get_published_course_catalog()
  from public;
grant execute on function public.get_published_course_catalog()
  to anon, authenticated;

create function public.get_published_free_lectures()
returns table (
  id uuid,
  title text,
  duration_seconds integer,
  created_at timestamptz,
  course_id uuid,
  course_slug text,
  course_title text,
  thumbnail_url text,
  thumbnail_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    l.id,
    l.title,
    l.duration_seconds,
    l.created_at,
    c.id,
    c.slug,
    c.title,
    c.thumbnail_url,
    c.thumbnail_path
  from public.lectures l
  join public.courses c on c.id = l.course_id
  where l.is_free
    and l.is_published
    and c.is_published
  order by l.created_at desc;
$$;

revoke all on function public.get_published_free_lectures()
  from public;
grant execute on function public.get_published_free_lectures()
  to anon, authenticated;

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
  left join public.lectures l
    on l.chapter_id = ch.id
    and l.is_published
  where c.id = p_course_id
    and c.is_published
  order by ch.position, l.position nulls first;
$$;

revoke all on function public.get_published_course_outline(uuid)
  from public;
grant execute on function public.get_published_course_outline(uuid)
  to anon, authenticated;

create or replace function public.get_published_course_instructors(
  p_course_id uuid
)
returns table (
  full_name text,
  role text
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    coalesce(nullif(trim(p.full_name), ''), 'Course instructor'),
    cm.role
  from public.courses c
  join public.course_members cm on cm.course_id = c.id
  join public.profiles p on p.id = cm.user_id
  where c.id = p_course_id
    and c.is_published
    and cm.role in ('owner', 'instructor')
  order by case cm.role when 'owner' then 0 else 1 end, p.full_name;
$$;

revoke all on function public.get_published_course_instructors(uuid)
  from public;
grant execute on function public.get_published_course_instructors(uuid)
  to anon, authenticated;

create function public.get_course_lesson_content(p_lecture_id uuid)
returns table (
  id uuid,
  course_id uuid,
  title text,
  description text,
  lesson_type text,
  video_provider text,
  video_ref text,
  text_content text,
  material_url text,
  duration_seconds integer,
  is_free_preview boolean,
  is_published boolean,
  lesson_position integer
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is null then
    raise insufficient_privilege using message = 'Sign in to access lesson content';
  end if;

  return query
  select
    l.id,
    l.course_id,
    l.title,
    l.description,
    l.lesson_type,
    l.video_provider,
    l.video_ref,
    l.text_content,
    l.material_url,
    l.duration_seconds,
    l.is_free,
    l.is_published,
    l.position
  from public.lectures l
  join public.courses c on c.id = l.course_id
  where l.id = p_lecture_id
    and (
      public.can_access_course_content(l.course_id)
      or (
        c.is_published
        and l.is_published
        and (
          l.is_free
          or exists (
            select 1
            from public.enrollments e
            where e.user_id = (select auth.uid())
              and e.course_id = l.course_id
          )
        )
      )
    );

  if not found then
    raise insufficient_privilege using message = 'Enrollment or preview access required';
  end if;
end;
$$;

revoke all on function public.get_course_lesson_content(uuid)
  from public, anon;
grant execute on function public.get_course_lesson_content(uuid)
  to authenticated;

drop policy if exists "Course members can read authorized membership rows"
  on public.course_members;
create policy "Course members can read authorized membership rows"
  on public.course_members
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.can_access_course_content(course_id)
    or public.is_admin()
  );

create function public.is_published_course_thumbnail(p_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.courses c
    where c.thumbnail_path = p_name
      and c.is_published
  );
$$;

revoke all on function public.is_published_course_thumbnail(text)
  from public;
grant execute on function public.is_published_course_thumbnail(text)
  to anon, authenticated;

drop policy if exists "Users can read published or assigned lectures"
  on public.lectures;
create policy "Users can read unlocked published lessons"
  on public.lectures
  for select
  to authenticated
  using (
    public.can_access_course_content(course_id)
    or (
      is_published
      and exists (
        select 1
        from public.courses
        where courses.id = lectures.course_id
          and courses.is_published
      )
      and (
        is_free
        or exists (
          select 1
          from public.enrollments
          where enrollments.course_id = lectures.course_id
            and enrollments.user_id = (select auth.uid())
        )
      )
    )
  );

grant select on storage.objects to anon;
create policy "Guests can read published course thumbnails"
  on storage.objects
  for select
  to anon
  using (
    bucket_id = 'course-thumbnails'
    and public.is_published_course_thumbnail(storage.objects.name)
  );
