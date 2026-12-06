alter table public.courses
  add column workflow_status text not null default 'draft';

update public.courses
set workflow_status = case
  when is_published then 'published'
  else 'draft'
end;

alter table public.courses
  add constraint courses_workflow_status_check
  check (workflow_status in ('draft', 'pending_review', 'published'));

create table public.chapters (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 160),
  description text not null default '' check (length(description) <= 2000),
  position integer not null check (position > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chapters_course_position_key
    unique (course_id, position)
    deferrable initially immediate,
  unique (id, course_id)
);

insert into public.chapters (course_id, title, position)
select courses.id, 'Course content', 1
from public.courses
where exists (
  select 1
  from public.lectures
  where lectures.course_id = courses.id
);

alter table public.lectures
  add column chapter_id uuid;

update public.lectures
set chapter_id = chapters.id
from public.chapters
where chapters.course_id = lectures.course_id
  and chapters.position = 1;

alter table public.lectures
  alter column chapter_id set not null,
  add constraint lectures_chapter_course_fk
    foreign key (chapter_id, course_id)
    references public.chapters (id, course_id)
    on delete restrict;

alter table public.lectures
  drop constraint lectures_course_id_position_key,
  add constraint lectures_course_position_key
    unique (course_id, position)
    deferrable initially immediate;

create index lectures_chapter_position_idx
  on public.lectures (chapter_id, position);

create function public.is_course_member_role(
  p_course_id uuid,
  p_roles text[]
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.course_members
    where course_id = p_course_id
      and user_id = (select auth.uid())
      and role = any(p_roles)
  );
$$;

create function public.is_course_owner(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_course_member_role(p_course_id, array['owner']::text[])
    or exists (
      select 1
      from public.courses
      where id = p_course_id
        and created_by = (select auth.uid())
    );
$$;

create function public.can_access_course_content(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin()
    or public.is_course_owner(p_course_id)
    or public.is_course_member_role(
      p_course_id,
      array['instructor', 'assistant']::text[]
    );
$$;

create function public.can_edit_course_content(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin()
    or public.is_course_owner(p_course_id)
    or public.is_course_member_role(
      p_course_id,
      array['instructor']::text[]
    );
$$;

create function public.can_manage_course(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin() or public.is_course_owner(p_course_id);
$$;

create function public.can_publish_course(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.is_admin()
    or public.is_course_owner(p_course_id)
    or public.is_course_member_role(
      p_course_id,
      array['instructor']::text[]
    );
$$;

revoke all on function public.is_course_member_role(uuid, text[])
  from public, anon;
revoke all on function public.is_course_owner(uuid) from public, anon;
revoke all on function public.can_access_course_content(uuid)
  from public, anon;
revoke all on function public.can_edit_course_content(uuid)
  from public, anon;
revoke all on function public.can_manage_course(uuid) from public, anon;
revoke all on function public.can_publish_course(uuid) from public, anon;
grant execute on function public.is_course_member_role(uuid, text[])
  to authenticated;
grant execute on function public.is_course_owner(uuid) to authenticated;
grant execute on function public.can_access_course_content(uuid)
  to authenticated;
grant execute on function public.can_edit_course_content(uuid)
  to authenticated;
grant execute on function public.can_manage_course(uuid) to authenticated;
grant execute on function public.can_publish_course(uuid) to authenticated;

create function public.reorder_course_chapters(
  p_course_id uuid,
  p_chapter_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.can_edit_course_content(p_course_id) then
    raise insufficient_privilege using message = 'Course content permission required';
  end if;

  select count(*) into v_count
  from public.chapters
  where course_id = p_course_id;

  if cardinality(coalesce(p_chapter_ids, '{}'::uuid[])) <> v_count
    or (
      select count(distinct submitted.id)
      from unnest(coalesce(p_chapter_ids, '{}'::uuid[])) as submitted(id)
    ) <> v_count
    or exists (
      select 1
      from unnest(coalesce(p_chapter_ids, '{}'::uuid[])) as submitted(id)
      where not exists (
        select 1
        from public.chapters
        where id = submitted.id
          and course_id = p_course_id
      )
    )
  then
    raise invalid_parameter_value using message = 'Chapter order must include every course chapter exactly once';
  end if;

  set constraints all deferred;

  update public.chapters
  set position = submitted.ordinality::integer
  from unnest(coalesce(p_chapter_ids, '{}'::uuid[]))
    with ordinality as submitted(id, ordinality)
  where chapters.id = submitted.id
    and chapters.course_id = p_course_id;

  set constraints all immediate;
end;
$$;

create function public.reorder_course_lessons(
  p_course_id uuid,
  p_lecture_ids uuid[]
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not public.can_edit_course_content(p_course_id) then
    raise insufficient_privilege using message = 'Course content permission required';
  end if;

  select count(*) into v_count
  from public.lectures
  where course_id = p_course_id;

  if cardinality(coalesce(p_lecture_ids, '{}'::uuid[])) <> v_count
    or (
      select count(distinct submitted.id)
      from unnest(coalesce(p_lecture_ids, '{}'::uuid[])) as submitted(id)
    ) <> v_count
    or exists (
      select 1
      from unnest(coalesce(p_lecture_ids, '{}'::uuid[])) as submitted(id)
      where not exists (
        select 1
        from public.lectures
        where id = submitted.id
          and course_id = p_course_id
      )
    )
  then
    raise invalid_parameter_value using message = 'Lesson order must include every course lesson exactly once';
  end if;

  set constraints all deferred;

  update public.lectures
  set position = submitted.ordinality::integer
  from unnest(coalesce(p_lecture_ids, '{}'::uuid[]))
    with ordinality as submitted(id, ordinality)
  where lectures.id = submitted.id
    and lectures.course_id = p_course_id;

  set constraints all immediate;
end;
$$;

revoke all on function public.reorder_course_chapters(uuid, uuid[])
  from public, anon;
revoke all on function public.reorder_course_lessons(uuid, uuid[])
  from public, anon;
grant execute on function public.reorder_course_chapters(uuid, uuid[])
  to authenticated;
grant execute on function public.reorder_course_lessons(uuid, uuid[])
  to authenticated;

create or replace function public.sync_course_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE'
    and old.created_by is distinct from new.created_by
    and old.created_by is not null
  then
    delete from public.course_members
    where course_id = old.id
      and user_id = old.created_by
      and role = 'owner';
  end if;

  if new.created_by is not null then
    insert into public.course_members (course_id, user_id, role)
    values (new.id, new.created_by, 'owner')
    on conflict (course_id, user_id)
    do update set role = 'owner';
  end if;

  return new;
end;
$$;

insert into public.course_members (course_id, user_id, role)
select id, created_by, 'owner'
from public.courses
where created_by is not null
on conflict (course_id, user_id)
do update set role = 'owner';

create function public.prepare_course_workflow()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_is_admin boolean;
  v_can_manage boolean;
  v_can_publish boolean;
  v_workflow_changed boolean;
begin
  if tg_op = 'INSERT' then
    if new.is_published then
      new.workflow_status := 'published';
    else
      new.is_published := new.workflow_status = 'published';
    end if;
    return new;
  end if;

  v_is_admin := public.is_admin();
  v_can_manage := public.can_manage_course(old.id);
  v_can_publish := public.can_publish_course(old.id);

  if new.price_inr is distinct from old.price_inr
    and not v_can_manage
  then
    raise insufficient_privilege using message = 'Only course owners can change pricing';
  end if;

  if new.created_by is distinct from old.created_by
    and not v_can_manage
  then
    raise insufficient_privilege using message = 'Only course owners can transfer ownership';
  end if;
  if new.created_by is null
    and new.created_by is distinct from old.created_by
    and not v_is_admin
  then
    raise insufficient_privilege using message = 'A course owner cannot be removed';
  end if;

  v_workflow_changed := new.workflow_status is distinct from old.workflow_status;
  if v_workflow_changed then
    if not v_can_publish then
      raise insufficient_privilege using message = 'Course workflow permission required';
    end if;

    if not v_is_admin and not (
      (old.workflow_status = 'draft'
        and new.workflow_status in ('pending_review', 'published'))
      or (old.workflow_status = 'pending_review'
        and new.workflow_status in ('draft', 'published'))
      or (old.workflow_status = 'published'
        and new.workflow_status = 'draft')
    ) then
      raise insufficient_privilege using message = 'Invalid course workflow transition';
    end if;

    new.is_published := new.workflow_status = 'published';
  elsif new.is_published is distinct from old.is_published then
    if not v_can_publish then
      raise insufficient_privilege using message = 'Course workflow permission required';
    end if;

    new.workflow_status := case
      when new.is_published then 'published'
      else 'draft'
    end;

    if not v_is_admin and not (
      (old.workflow_status = 'draft'
        and new.workflow_status = 'published')
      or (old.workflow_status = 'pending_review'
        and new.workflow_status in ('draft', 'published'))
      or (old.workflow_status = 'published'
        and new.workflow_status = 'draft')
    ) then
      raise insufficient_privilege using message = 'Invalid course workflow transition';
    end if;
  end if;

  return new;
end;
$$;

revoke all on function public.prepare_course_workflow()
  from public, anon, authenticated;

create trigger courses_prepare_workflow
  before insert or update on public.courses
  for each row execute function public.prepare_course_workflow();

create function public.sync_course_lesson_publication()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_published is distinct from old.is_published then
    update public.lectures
    set is_published = new.is_published
    where course_id = new.id
      and is_published is distinct from new.is_published;
  end if;
  return new;
end;
$$;

revoke all on function public.sync_course_lesson_publication()
  from public, anon, authenticated;

create trigger courses_sync_lesson_publication
  after update on public.courses
  for each row execute function public.sync_course_lesson_publication();

create function public.assign_legacy_lecture_chapter()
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

  if not new.is_published and exists (
    select 1
    from public.courses
    where id = new.course_id
      and is_published
  ) then
    new.is_published := true;
  end if;

  return new;
end;
$$;

revoke all on function public.assign_legacy_lecture_chapter()
  from public, anon, authenticated;

create trigger lectures_assign_default_chapter
  before insert on public.lectures
  for each row execute function public.assign_legacy_lecture_chapter();

alter table public.course_members enable row level security;
revoke all on public.course_members from public, anon, authenticated;
grant select, insert, update, delete on public.course_members to authenticated;

drop policy "Users can read their own course memberships"
  on public.course_members;
create policy "Course members can read authorized membership rows"
  on public.course_members
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_course_owner(course_id)
    or public.is_admin()
  );

create policy "Course owners can add members"
  on public.course_members
  for insert
  to authenticated
  with check (
    role in ('instructor', 'assistant')
    and (
      public.is_course_owner(course_id)
      or public.is_admin()
    )
  );

create policy "Course owners can update members"
  on public.course_members
  for update
  to authenticated
  using (
    role in ('instructor', 'assistant')
    and (
      public.is_course_owner(course_id)
      or public.is_admin()
    )
  )
  with check (
    role in ('instructor', 'assistant')
    and (
      public.is_course_owner(course_id)
      or public.is_admin()
    )
  );

create policy "Course owners can remove members"
  on public.course_members
  for delete
  to authenticated
  using (
    role in ('instructor', 'assistant')
    and (
      public.is_course_owner(course_id)
      or public.is_admin()
    )
  );

drop policy if exists "Signed-in users can read published courses"
  on public.courses;
drop policy if exists "Instructors can read their own courses"
  on public.courses;
drop policy if exists "Instructors can create their own courses"
  on public.courses;
drop policy if exists "Instructors can update their own courses"
  on public.courses;

create policy "Users can read published or assigned courses"
  on public.courses
  for select
  to authenticated
  using (
    is_published
    or public.can_access_course_content(id)
  );

create policy "Instructors can create courses"
  on public.courses
  for insert
  to authenticated
  with check (
    created_by = (select auth.uid())
    and (
      (select public.is_course_editor())
      or (select public.has_role('instructor'))
    )
  );

create policy "Course members can update assigned courses"
  on public.courses
  for update
  to authenticated
  using (public.can_edit_course_content(id))
  with check (public.can_edit_course_content(id));

create policy "Course owners can delete assigned courses"
  on public.courses
  for delete
  to authenticated
  using (public.can_manage_course(id));

alter table public.chapters enable row level security;
revoke all on public.chapters from public, anon, authenticated;
grant select, insert, update, delete on public.chapters to authenticated;

create policy "Users can read published or assigned chapters"
  on public.chapters
  for select
  to authenticated
  using (
    public.can_access_course_content(course_id)
    or exists (
      select 1
      from public.courses
      where courses.id = chapters.course_id
        and courses.is_published
    )
  );

create policy "Course instructors can add chapters"
  on public.chapters
  for insert
  to authenticated
  with check (public.can_edit_course_content(course_id));

create policy "Course instructors can update chapters"
  on public.chapters
  for update
  to authenticated
  using (public.can_edit_course_content(course_id))
  with check (public.can_edit_course_content(course_id));

create policy "Course instructors can delete chapters"
  on public.chapters
  for delete
  to authenticated
  using (public.can_edit_course_content(course_id));

drop policy if exists "Signed-in users can read published lectures"
  on public.lectures;
drop policy if exists "Instructors can add lectures to their own courses"
  on public.lectures;
drop policy if exists "Instructors can update lectures in their own courses"
  on public.lectures;

create policy "Users can read published or assigned lectures"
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
    )
  );

create policy "Course instructors can add lessons"
  on public.lectures
  for insert
  to authenticated
  with check (public.can_edit_course_content(course_id));

create policy "Course instructors can update lessons"
  on public.lectures
  for update
  to authenticated
  using (public.can_edit_course_content(course_id))
  with check (public.can_edit_course_content(course_id));

create policy "Course instructors can delete lessons"
  on public.lectures
  for delete
  to authenticated
  using (public.can_edit_course_content(course_id));

drop policy if exists "Course members can read course materials"
  on public.notes;
create policy "Course members can read course materials"
  on public.notes
  for select
  to authenticated
  using (
    course_id is not null
    and public.can_access_course_content(course_id)
  );

create policy "Course instructors can add course materials"
  on public.notes
  for insert
  to authenticated
  with check (
    course_id is not null
    and public.can_edit_course_content(course_id)
  );

create policy "Course instructors can update course materials"
  on public.notes
  for update
  to authenticated
  using (
    course_id is not null
    and public.can_edit_course_content(course_id)
  )
  with check (
    course_id is not null
    and public.can_edit_course_content(course_id)
  );

create policy "Course instructors can delete course materials"
  on public.notes
  for delete
  to authenticated
  using (
    course_id is not null
    and public.can_edit_course_content(course_id)
  );

grant select, insert, update, delete on public.notes to authenticated;

create function public.can_edit_course_thumbnail(p_path text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when p_path ~ '^courses/[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[1-8][0-9a-fA-F]{3}-[89aAbB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}/[^/]+$'
    then public.can_edit_course_content(split_part(p_path, '/', 2)::uuid)
    else false
  end;
$$;

revoke all on function public.can_edit_course_thumbnail(text)
  from public, anon;
grant execute on function public.can_edit_course_thumbnail(text)
  to authenticated;

drop policy if exists "Admins can upload course thumbnails" on storage.objects;
drop policy if exists "Admins can update course thumbnails" on storage.objects;
drop policy if exists "Admins can delete course thumbnails" on storage.objects;
create policy "Course editors can upload course thumbnails"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'course-thumbnails'
    and (
      public.is_admin()
      or public.can_edit_course_thumbnail(name)
    )
  );
create policy "Course editors can update course thumbnails"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and (
      public.is_admin()
      or public.can_edit_course_thumbnail(name)
    )
  )
  with check (
    bucket_id = 'course-thumbnails'
    and (
      public.is_admin()
      or public.can_edit_course_thumbnail(name)
    )
  );
create policy "Course editors can delete course thumbnails"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'course-thumbnails'
    and (
      public.is_admin()
      or public.can_edit_course_thumbnail(name)
    )
  );

drop policy if exists "Only admins can insert course thumbnails"
  on storage.objects;
drop policy if exists "Only admins can update course thumbnails"
  on storage.objects;
drop policy if exists "Only admins can delete course thumbnails"
  on storage.objects;
create policy "Only course members can insert course thumbnails"
  on storage.objects as restrictive
  for insert to authenticated
  with check (
    bucket_id <> 'course-thumbnails'
    or public.is_admin()
    or public.can_edit_course_thumbnail(name)
  );
create policy "Only course members can update course thumbnails"
  on storage.objects as restrictive
  for update to authenticated
  using (
    bucket_id <> 'course-thumbnails'
    or public.is_admin()
    or public.can_edit_course_thumbnail(name)
  )
  with check (
    bucket_id <> 'course-thumbnails'
    or public.is_admin()
    or public.can_edit_course_thumbnail(name)
  );
create policy "Only course members can delete course thumbnails"
  on storage.objects as restrictive
  for delete to authenticated
  using (
    bucket_id <> 'course-thumbnails'
    or public.is_admin()
    or public.can_edit_course_thumbnail(name)
  );

create table public.course_audit_log (
  id bigint generated always as identity primary key,
  course_id uuid not null,
  actor_id uuid references auth.users (id) on delete set null,
  entity_type text not null,
  entity_id uuid not null,
  action text not null,
  changed_fields text[] not null default '{}',
  created_at timestamptz not null default now()
);

create index course_audit_log_course_created_idx
  on public.course_audit_log (course_id, created_at desc);

alter table public.course_audit_log enable row level security;
revoke all on public.course_audit_log from public, anon, authenticated;
grant select on public.course_audit_log to authenticated;

create policy "Course owners and admins can read course audit logs"
  on public.course_audit_log
  for select
  to authenticated
  using (
    public.is_course_owner(course_id)
    or public.is_admin()
  );

create function public.audit_course_domain_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_old jsonb;
  v_new jsonb;
  v_row jsonb;
  v_course_id uuid;
  v_entity_id uuid;
  v_action text;
  v_fields text[] := '{}';
begin
  if tg_op = 'DELETE' then
    v_old := to_jsonb(old);
    v_row := v_old;
    v_action := 'deleted';
  elsif tg_op = 'INSERT' then
    v_new := to_jsonb(new);
    v_row := v_new;
    v_action := 'created';
  else
    v_old := to_jsonb(old);
    v_new := to_jsonb(new);
    v_row := v_new;
    v_action := 'updated';
    select coalesce(array_agg(key order by key), '{}')
    into v_fields
    from jsonb_each(v_new) as entry(key, value)
    where v_old -> entry.key is distinct from entry.value;
    if tg_table_name = 'courses'
      and (
        'workflow_status' = any(v_fields)
        or 'is_published' = any(v_fields)
      )
    then
      v_action := 'workflow_changed';
    end if;
  end if;

  if tg_table_name = 'courses' then
    v_course_id := (v_row ->> 'id')::uuid;
  else
    v_course_id := nullif(v_row ->> 'course_id', '')::uuid;
  end if;

  if v_course_id is null then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  v_entity_id := coalesce(
    nullif(v_row ->> 'id', '')::uuid,
    nullif(v_row ->> 'user_id', '')::uuid
  );

  insert into public.course_audit_log (
    course_id,
    actor_id,
    entity_type,
    entity_id,
    action,
    changed_fields
  )
  values (
    v_course_id,
    (select auth.uid()),
    tg_table_name,
    v_entity_id,
    v_action,
    v_fields
  );

  if tg_op = 'DELETE' then
    return old;
  end if;
  return new;
end;
$$;

revoke all on function public.audit_course_domain_change()
  from public, anon, authenticated;

create trigger audit_course_changes
  after insert or update or delete on public.courses
  for each row execute function public.audit_course_domain_change();

create trigger audit_course_member_changes
  after insert or update or delete on public.course_members
  for each row execute function public.audit_course_domain_change();

create trigger audit_chapter_changes
  after insert or update or delete on public.chapters
  for each row execute function public.audit_course_domain_change();

create trigger audit_lesson_changes
  after insert or update or delete on public.lectures
  for each row execute function public.audit_course_domain_change();

create trigger audit_course_material_changes
  after insert or update or delete on public.notes
  for each row execute function public.audit_course_domain_change();
