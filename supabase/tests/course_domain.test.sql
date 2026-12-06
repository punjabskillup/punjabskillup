begin;

select plan(43);

insert into auth.users (
  id,
  instance_id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  raw_app_meta_data,
  raw_user_meta_data,
  created_at,
  updated_at
)
values
  (
    '00000000-0000-4000-8000-000000000101',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'course-owner@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Course Owner"}',
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000102',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'course-instructor@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Course Instructor"}',
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000103',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'course-assistant@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Course Assistant"}',
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000104',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'course-outsider@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Course Outsider"}',
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000105',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'course-other-owner@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Other Course Owner"}',
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000106',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'course-admin@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Course Admin"}',
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000107',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'course-new-member@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"New Course Member"}',
    now(),
    now()
  );

insert into public.admin_users (user_id)
values ('00000000-0000-4000-8000-000000000106');

insert into public.courses (
  id,
  slug,
  title,
  description,
  price_inr,
  is_published,
  workflow_status,
  created_by
)
values
  (
    '00000000-0000-4000-8000-000000000111',
    'phase2-course-one',
    'Phase 2 Course One',
    '',
    100,
    false,
    'draft',
    '00000000-0000-4000-8000-000000000101'
  ),
  (
    '00000000-0000-4000-8000-000000000112',
    'phase2-course-two',
    'Phase 2 Course Two',
    '',
    0,
    false,
    'draft',
    '00000000-0000-4000-8000-000000000105'
  );

insert into public.course_members (course_id, user_id, role)
values
  (
    '00000000-0000-4000-8000-000000000111',
    '00000000-0000-4000-8000-000000000102',
    'instructor'
  ),
  (
    '00000000-0000-4000-8000-000000000111',
    '00000000-0000-4000-8000-000000000103',
    'assistant'
  );

insert into public.chapters (id, course_id, title, position)
values
  (
    '00000000-0000-4000-8000-000000000121',
    '00000000-0000-4000-8000-000000000111',
    'Foundations',
    1
  ),
  (
    '00000000-0000-4000-8000-000000000122',
    '00000000-0000-4000-8000-000000000111',
    'Advanced',
    2
  ),
  (
    '00000000-0000-4000-8000-000000000123',
    '00000000-0000-4000-8000-000000000112',
    'Other course chapter',
    1
  );

insert into public.lectures (
  id,
  course_id,
  chapter_id,
  title,
  position,
  video_provider,
  video_ref,
  is_published
)
values
  (
    '00000000-0000-4000-8000-000000000131',
    '00000000-0000-4000-8000-000000000111',
    '00000000-0000-4000-8000-000000000121',
    'Lesson 1',
    1,
    'bunny',
    '00000000-0000-4000-8000-000000000001',
    false
  ),
  (
    '00000000-0000-4000-8000-000000000132',
    '00000000-0000-4000-8000-000000000111',
    '00000000-0000-4000-8000-000000000122',
    'Lesson 2',
    2,
    'bunny',
    '00000000-0000-4000-8000-000000000002',
    false
  );

insert into public.notes (id, course_id, title, body, is_published)
values (
  '00000000-0000-4000-8000-000000000141',
  '00000000-0000-4000-8000-000000000111',
  'Draft course material',
  'Material body',
  false
);

select is(
  (select count(*) from public.course_members
    where course_id = '00000000-0000-4000-8000-000000000111'
      and user_id = '00000000-0000-4000-8000-000000000101'
      and role = 'owner'),
  1::bigint,
  'course creators receive owner membership'
);

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000104',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000104","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*) from public.courses
    where id = '00000000-0000-4000-8000-000000000111'),
  0::bigint,
  'outsiders cannot read draft courses'
);
select is(
  (select count(*) from public.chapters
    where course_id = '00000000-0000-4000-8000-000000000111'),
  0::bigint,
  'outsiders cannot read draft course chapters'
);
select is(
  (select count(*) from public.course_members
    where course_id = '00000000-0000-4000-8000-000000000111'),
  0::bigint,
  'outsiders cannot inspect another course membership roster'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000102',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000102","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*) from public.courses
    where id = '00000000-0000-4000-8000-000000000111'),
  1::bigint,
  'instructors can read their assigned draft course'
);
select is(
  (select count(*) from public.courses
    where id = '00000000-0000-4000-8000-000000000112'),
  0::bigint,
  'instructors cannot read another course draft'
);
select is(
  (select count(*) from public.chapters
    where course_id = '00000000-0000-4000-8000-000000000111'),
  2::bigint,
  'instructors can read the complete chapter outline'
);
select is(
  (select count(*) from public.lectures
    where course_id = '00000000-0000-4000-8000-000000000111'),
  2::bigint,
  'instructors can read all lessons in their assigned course'
);
with updated as (
  update public.courses
  set title = 'Instructor updated title'
  where id = '00000000-0000-4000-8000-000000000111'
  returning 1
)
select is(
  (select count(*) from updated),
  1::bigint,
  'instructors can edit course content'
);
insert into public.chapters (course_id, title, position)
values (
  '00000000-0000-4000-8000-000000000111',
  'Instructor Chapter',
  3
);
select is(
  (select count(*) from public.chapters
    where course_id = '00000000-0000-4000-8000-000000000111'
      and title = 'Instructor Chapter'),
  1::bigint,
  'instructors can add chapters'
);
insert into public.lectures (
  course_id,
  chapter_id,
  title,
  position,
  video_provider,
  video_ref
)
values (
  '00000000-0000-4000-8000-000000000111',
  '00000000-0000-4000-8000-000000000121',
  'Instructor Lesson',
  3,
  'bunny',
  '00000000-0000-4000-8000-000000000003'
);
select is(
  (select count(*) from public.lectures
    where course_id = '00000000-0000-4000-8000-000000000111'
      and title = 'Instructor Lesson'),
  1::bigint,
  'instructors can add lessons to their chapters'
);
insert into public.notes (course_id, title, body)
values (
  '00000000-0000-4000-8000-000000000111',
  'Instructor material',
  'Instructor material body'
);
select is(
  (select count(*) from public.notes
    where course_id = '00000000-0000-4000-8000-000000000111'
      and title = 'Instructor material'),
  1::bigint,
  'instructors can add course materials'
);
select lives_ok(
  $$select public.reorder_course_chapters(
      '00000000-0000-4000-8000-000000000111',
      array[
        '00000000-0000-4000-8000-000000000122',
        '00000000-0000-4000-8000-000000000121',
        (select id::text from public.chapters
          where course_id = '00000000-0000-4000-8000-000000000111'
            and title = 'Instructor Chapter')
      ]::uuid[]
    )$$,
  'instructors can reorder chapters'
);
select lives_ok(
  $$select public.reorder_course_lessons(
      '00000000-0000-4000-8000-000000000111',
      array[
        '00000000-0000-4000-8000-000000000132',
        '00000000-0000-4000-8000-000000000131',
        (select id::text from public.lectures
          where course_id = '00000000-0000-4000-8000-000000000111'
            and title = 'Instructor Lesson')
      ]::uuid[]
    )$$,
  'instructors can reorder lessons'
);
select throws_ok(
  $$select public.reorder_course_chapters(
      '00000000-0000-4000-8000-000000000111',
      array[
        '00000000-0000-4000-8000-000000000121',
        '00000000-0000-4000-8000-000000000122',
        '00000000-0000-4000-8000-000000000123'
      ]::uuid[]
    )$$,
  '22023',
  null,
  'chapter reordering rejects cross-course IDs'
);

update public.courses
set workflow_status = 'published'
where id = '00000000-0000-4000-8000-000000000111';
select is(
  (select workflow_status from public.courses
    where id = '00000000-0000-4000-8000-000000000111'),
  'published',
  'instructors can publish their assigned course'
);
select is(
  (select is_published from public.courses
    where id = '00000000-0000-4000-8000-000000000111'),
  true,
  'legacy course publication flag follows workflow status'
);
select throws_ok(
  $$update public.courses
    set price_inr = 200
    where id = '00000000-0000-4000-8000-000000000111'$$,
  '42501',
  null,
  'instructors cannot change course pricing'
);
select throws_ok(
  $$insert into public.course_members (course_id, user_id, role)
    values (
      '00000000-0000-4000-8000-000000000111',
      '00000000-0000-4000-8000-000000000107',
      'assistant'
    )$$,
  '42501',
  null,
  'instructors cannot manage course members'
);
select throws_ok(
  $$update public.courses
    set workflow_status = 'pending_review'
    where id = '00000000-0000-4000-8000-000000000111'$$,
  '42501',
  null,
  'invalid workflow transitions are rejected'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000103',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000103","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*) from public.lectures
    where course_id = '00000000-0000-4000-8000-000000000111'),
  3::bigint,
  'assistants can read course lessons'
);
with updated as (
  update public.courses
  set title = 'Assistant must not edit'
  where id = '00000000-0000-4000-8000-000000000111'
  returning 1
)
select is(
  (select count(*) from updated),
  0::bigint,
  'assistants cannot edit course content'
);
with updated as (
  update public.courses
  set price_inr = 300
  where id = '00000000-0000-4000-8000-000000000111'
  returning 1
)
select is(
  (select count(*) from updated),
  0::bigint,
  'assistants cannot change course pricing'
);
with updated as (
  update public.courses
  set workflow_status = 'draft'
  where id = '00000000-0000-4000-8000-000000000111'
  returning 1
)
select is(
  (select count(*) from updated),
  0::bigint,
  'assistants cannot change course workflow'
);
select throws_ok(
  $$insert into public.chapters (course_id, title, position)
    values (
      '00000000-0000-4000-8000-000000000111',
      'Assistant chapter',
      4
    )$$,
  '42501',
  null,
  'assistants cannot add chapters'
);
select throws_ok(
  $$insert into public.course_members (course_id, user_id, role)
    values (
      '00000000-0000-4000-8000-000000000111',
      '00000000-0000-4000-8000-000000000107',
      'assistant'
    )$$,
  '42501',
  null,
  'assistants cannot manage course members'
);
select throws_ok(
  $$insert into public.notes (course_id, title, body)
    values (
      '00000000-0000-4000-8000-000000000111',
      'Assistant material',
      'Not permitted'
    )$$,
  '42501',
  null,
  'assistants cannot add course materials'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000101',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000101","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*) from public.course_members
    where course_id = '00000000-0000-4000-8000-000000000111'),
  3::bigint,
  'owners can inspect their course membership roster'
);
insert into public.course_members (course_id, user_id, role)
values (
  '00000000-0000-4000-8000-000000000111',
  '00000000-0000-4000-8000-000000000107',
  'assistant'
);
select is(
  (select count(*) from public.course_members
    where course_id = '00000000-0000-4000-8000-000000000111'
      and user_id = '00000000-0000-4000-8000-000000000107'),
  1::bigint,
  'owners can add course members'
);
with updated as (
  update public.courses
  set price_inr = 200
  where id = '00000000-0000-4000-8000-000000000111'
  returning 1
)
select is(
  (select count(*) from updated),
  1::bigint,
  'owners can manage course pricing'
);
select throws_ok(
  $$update public.courses
    set created_by = null
    where id = '00000000-0000-4000-8000-000000000111'$$,
  '42501',
  null,
  'owners cannot orphan a course without transferring ownership'
);
update public.courses
set workflow_status = 'draft'
where id = '00000000-0000-4000-8000-000000000111';
select is(
  (select is_published from public.courses
    where id = '00000000-0000-4000-8000-000000000111'),
  false,
  'owners can return a course to draft'
);
update public.courses
set workflow_status = 'pending_review'
where id = '00000000-0000-4000-8000-000000000111';
select is(
  (select workflow_status from public.courses
    where id = '00000000-0000-4000-8000-000000000111'),
  'pending_review',
  'owners can submit a course for review'
);
update public.courses
set workflow_status = 'published'
where id = '00000000-0000-4000-8000-000000000111';
select is(
  (select workflow_status from public.courses
    where id = '00000000-0000-4000-8000-000000000111'),
  'published',
  'owners can approve a course after review'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000106',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000106","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*) from public.courses
    where id = '00000000-0000-4000-8000-000000000112'),
  1::bigint,
  'legacy SQL-bootstrapped admins can read every course'
);
with updated as (
  update public.courses
  set price_inr = 50
  where id = '00000000-0000-4000-8000-000000000112'
  returning 1
)
select is(
  (select count(*) from updated),
  1::bigint,
  'legacy SQL-bootstrapped admins retain course management'
);
insert into public.course_members (course_id, user_id, role)
values (
  '00000000-0000-4000-8000-000000000112',
  '00000000-0000-4000-8000-000000000107',
  'instructor'
);
select is(
  (select count(*) from public.course_members
    where course_id = '00000000-0000-4000-8000-000000000112'
      and user_id = '00000000-0000-4000-8000-000000000107'),
  1::bigint,
  'admins retain course-member management'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000104',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000104","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*) from public.courses
    where id = '00000000-0000-4000-8000-000000000111'),
  1::bigint,
  'published courses remain readable by signed-in users'
);
select is(
  (select count(*) from public.lectures
    where course_id = '00000000-0000-4000-8000-000000000111'),
  3::bigint,
  'published courses expose published lesson links'
);

reset role;
select is(
  (select array_agg(title order by position) from public.chapters
    where course_id = '00000000-0000-4000-8000-000000000111'),
  array['Advanced', 'Foundations', 'Instructor Chapter']::text[],
  'chapter reordering persists in order'
);
select is(
  (select array_agg(title order by position) from public.lectures
    where course_id = '00000000-0000-4000-8000-000000000111'),
  array['Lesson 2', 'Lesson 1', 'Instructor Lesson']::text[],
  'lesson reordering persists in order across chapters'
);
select is(
  (select course_id from public.lectures
    where id = '00000000-0000-4000-8000-000000000131'),
  '00000000-0000-4000-8000-000000000111'::uuid,
  'existing lecture IDs and course routes remain stable'
);
select ok(
  exists (
    select 1
    from public.course_audit_log
    where course_id = '00000000-0000-4000-8000-000000000111'
  ),
  'course content and workflow mutations are audited'
);

select * from finish();
rollback;
