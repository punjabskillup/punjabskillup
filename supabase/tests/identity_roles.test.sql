begin;

select plan(23);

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
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'identity-student@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Test Student"}',
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000002',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'identity-instructor@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Test Instructor"}',
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000003',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'identity-profile-admin@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"Legacy Profile Admin"}',
    now(),
    now()
  ),
  (
    '00000000-0000-4000-8000-000000000004',
    '00000000-0000-0000-0000-000000000000',
    'authenticated',
    'authenticated',
    'identity-sql-admin@example.test',
    '',
    now(),
    '{"provider":"email","providers":["email"]}',
    '{"full_name":"SQL Admin"}',
    now(),
    now()
  );

update public.profiles
set role = 'instructor'
where id = '00000000-0000-4000-8000-000000000002';

update public.profiles
set role = 'admin'
where id = '00000000-0000-4000-8000-000000000003';

insert into public.admin_users (user_id)
values ('00000000-0000-4000-8000-000000000004');

insert into public.courses (
  id,
  slug,
  title,
  description,
  price_inr,
  is_published,
  created_by
)
values (
  '00000000-0000-4000-8000-000000000011',
  'identity-role-test-course',
  'Identity role test course',
  '',
  0,
  false,
  '00000000-0000-4000-8000-000000000002'
);

insert into public.contact_messages (name, email, message)
values ('Test', 'identity-test@example.test', 'RLS test');

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000001',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);

select is(public.has_role('student'), true, 'new profiles receive the student role');
select is(public.has_role('admin'), false, 'profile role alone does not grant admin');
select is(
  public.get_my_roles(),
  array['student']::text[],
  'role listing is scoped to the current user'
);

set local role authenticated;

select is(
  (select count(*) from public.user_roles),
  1::bigint,
  'users can read only their own role rows'
);
select throws_ok(
  $$insert into public.user_roles (user_id, role)
    values ('00000000-0000-4000-8000-000000000001', 'admin')$$,
  '42501',
  null,
  'users cannot grant themselves roles'
);
select throws_ok(
  $$update public.profiles set role = 'admin'
    where id = '00000000-0000-4000-8000-000000000001'$$,
  '42501',
  null,
  'users cannot change the legacy profile role'
);
select throws_ok(
  $$insert into public.admin_users (user_id)
    values ('00000000-0000-4000-8000-000000000001')$$,
  '42501',
  null,
  'admin bootstrap remains unavailable to authenticated users'
);

insert into public.instructor_applications (
  id,
  applicant_id,
  subjects,
  experience,
  statement
)
values (
  '00000000-0000-4000-8000-000000000021',
  '00000000-0000-4000-8000-000000000001',
  'Web development',
  'Five years teaching beginners.',
  'I would like to teach a course.'
);

select is(
  (select count(*) from public.instructor_applications),
  1::bigint,
  'applicants can read their own application'
);
select throws_ok(
  $$insert into public.instructor_applications
      (applicant_id, subjects, experience, statement)
    values (
      '00000000-0000-4000-8000-000000000002',
      'Web development',
      'Five years teaching beginners.',
      'Not my application'
    )$$,
  '42501',
  null,
  'applicants cannot submit on behalf of another user'
);

select throws_ok(
  $$update public.instructor_applications set status = 'approved'
    where id = '00000000-0000-4000-8000-000000000021'$$,
  '42501',
  null,
  'applicants cannot review instructor applications'
);

select is(
  (select status from public.instructor_applications
    where id = '00000000-0000-4000-8000-000000000021'),
  'pending',
  'applicants cannot approve their own application'
);

reset role;

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000002',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}',
  true
);

select is(public.has_role('instructor'), true, 'legacy instructors are mapped');
select is(public.is_course_editor(), true, 'legacy course editor helper is unchanged');

set local role authenticated;

select is(
  (select count(*) from public.course_members
    where course_id = '00000000-0000-4000-8000-000000000011'),
  1::bigint,
  'course owners can read their mapped membership'
);
insert into public.course_members (course_id, user_id, role)
    values (
      '00000000-0000-4000-8000-000000000011',
      '00000000-0000-4000-8000-000000000001',
      'instructor'
    );
select is(
  (select count(*) from public.course_members
    where course_id = '00000000-0000-4000-8000-000000000011'
      and user_id = '00000000-0000-4000-8000-000000000001'
      and role = 'instructor'),
  1::bigint,
  'course owners can assign instructors'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000001',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
set local role authenticated;
select throws_ok(
  $$insert into public.course_members (course_id, user_id, role)
    values (
      '00000000-0000-4000-8000-000000000011',
      '00000000-0000-4000-8000-000000000003',
      'assistant'
    )$$,
  '42501',
  null,
  'non-owners cannot grant course memberships'
);

reset role;

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000004',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000004","role":"authenticated"}',
  true
);

select is(public.has_role('admin'), true, 'SQL admin bootstrap maps the admin role');
select is(public.is_admin(), true, 'legacy is_admin helper remains authoritative');

set local role authenticated;

select is(
  (select count(*) from public.instructor_applications),
  0::bigint,
  'instructor application review remains SQL-only'
);

select throws_ok(
  $$update public.instructor_applications set status = 'approved'
    where id = '00000000-0000-4000-8000-000000000021'$$,
  '42501',
  null,
  'admin role alone does not add a client-side approval path'
);

reset role;
reset request.jwt.claim.sub;
reset request.jwt.claims;
reset request.jwt.claim.role;

update public.instructor_applications
set status = 'approved',
    reviewed_by = '00000000-0000-4000-8000-000000000004'
where id = '00000000-0000-4000-8000-000000000021';

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000001',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);

select is(public.has_role('instructor'), true, 'approved applicants receive instructor role');

select is(
  (select count(*) from public.user_role_audit_log
    where user_id = '00000000-0000-4000-8000-000000000001'
      and role = 'instructor'
      and action = 'grant'
      and actor_id = '00000000-0000-4000-8000-000000000004'),
  1::bigint,
  'SQL role grants are audited with the trusted admin identity'
);

reset role;

select set_config(
  'request.jwt.claim.sub',
  '00000000-0000-4000-8000-000000000003',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}',
  true
);

set local role authenticated;

select is(
  (select count(*) from public.contact_messages),
  0::bigint,
  'legacy profile admin alone cannot read admin contact messages'
);

select * from finish();

rollback;
