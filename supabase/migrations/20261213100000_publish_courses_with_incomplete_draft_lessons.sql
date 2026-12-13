-- Publishing a course must not force incomplete draft lessons through the
-- lectures_published_content_check constraint. Keep valid lessons publishable
-- while leaving unfinished lessons as drafts.
create or replace function public.sync_course_lesson_publication()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_published is distinct from old.is_published then
    if new.is_published then
      update public.lectures
      set is_published = true
      where course_id = new.id
        and not is_published
        and (
          (lesson_type = 'video' and video_ref is not null)
          or (lesson_type = 'text' and nullif(trim(text_content), '') is not null)
          or (lesson_type = 'material' and material_url is not null)
          or lesson_type in ('quiz', 'assignment')
        );
    else
      update public.lectures
      set is_published = false
      where course_id = new.id
        and is_published;
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.assign_legacy_lecture_chapter()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_chapter_id uuid;
begin
  if new.chapter_id is null then
    select id
    into v_chapter_id
    from public.chapters
    where course_id = new.course_id
      and position = 1
    limit 1;

    if v_chapter_id is null then
      insert into public.chapters (course_id, title, position)
      values (new.course_id, 'Course content', 1)
      returning id into v_chapter_id;
    end if;

    new.chapter_id := v_chapter_id;
  end if;

  if not new.is_published
    and exists (
      select 1
      from public.courses
      where id = new.course_id
        and is_published
    )
    and (
      (new.lesson_type = 'video' and new.video_ref is not null)
      or (
        new.lesson_type = 'text'
        and nullif(trim(new.text_content), '') is not null
      )
      or (new.lesson_type = 'material' and new.material_url is not null)
      or new.lesson_type in ('quiz', 'assignment')
    )
  then
    new.is_published := true;
  end if;

  return new;
end;
$$;
