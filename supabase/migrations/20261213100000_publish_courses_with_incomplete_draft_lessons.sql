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
        and case lesson_type
          when 'video' then video_ref is not null
          when 'text' then nullif(trim(text_content), '') is not null
          when 'material' then material_url is not null
          else true
        end;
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
    and case new.lesson_type
      when 'video' then new.video_ref is not null
      when 'text' then nullif(trim(new.text_content), '') is not null
      when 'material' then new.material_url is not null
      else true
    end
  then
    new.is_published := true;
  end if;

  return new;
end;
$$;
