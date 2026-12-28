-- Replace this value with the Bunny Stream video UUID after upload.
-- This adds the same published Introduction video to the DSA and AI/ML courses.
do $$
declare
  bunny_video_id constant text := 'PASTE_BUNNY_VIDEO_ID_HERE';
  target_course record;
  first_chapter_id uuid;
  matching_courses integer;
begin
  if bunny_video_id = 'PASTE_BUNNY_VIDEO_ID_HERE'
    or bunny_video_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  then
    raise exception 'Set bunny_video_id to the uploaded Bunny Stream video UUID first';
  end if;

  select count(*) into matching_courses
  from public.courses
  where is_published
    and (
      slug = 'dsa-in-cpp'
      or title ilike '%AI%ML%'
      or (
        title ilike '%Artificial Intelligence%'
        and title ilike '%Machine Learning%'
      )
    );

  if matching_courses <> 2 then
    raise exception 'Expected exactly the published DSA and AI/ML courses, found %; adjust the course title filters before running', matching_courses;
  end if;

  set constraints chapters_course_position_key, lectures_course_position_key deferred;

  for target_course in
    select id, title
    from public.courses
    where is_published
      and (
        slug = 'dsa-in-cpp'
        or title ilike '%AI%ML%'
        or (
          title ilike '%Artificial Intelligence%'
          and title ilike '%Machine Learning%'
        )
      )
  loop
    if exists (
      select 1
      from public.lectures
      where course_id = target_course.id
        and lower(trim(title)) = 'introduction'
    ) then
      continue;
    end if;

    select id into first_chapter_id
    from public.chapters
    where course_id = target_course.id
    order by position, id
    limit 1;

    if first_chapter_id is null then
      insert into public.chapters (course_id, title, position)
      values (target_course.id, 'Course introduction', 1)
      returning id into first_chapter_id;
    end if;

    update public.lectures
    set position = position + 1
    where course_id = target_course.id;

    insert into public.lectures (
      course_id,
      chapter_id,
      title,
      description,
      position,
      lesson_type,
      video_provider,
      video_ref,
      is_free,
      is_published
    ) values (
      target_course.id,
      first_chapter_id,
      'Introduction',
      'An introduction to the course and what you will learn.',
      1,
      'video',
      'bunny',
      bunny_video_id,
      false,
      true
    );
  end loop;
end;
$$;
