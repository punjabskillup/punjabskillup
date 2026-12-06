do $$
declare
  v_row record;
begin
  for v_row in
    select role, count(*) as row_count
    from public.profiles
    group by role
    order by role
  loop
    raise notice 'Identity migration baseline: profiles.role=%; rows=%',
      v_row.role,
      v_row.row_count;
  end loop;

  raise notice 'Identity migration baseline: admin_users rows=%',
    (select count(*) from public.admin_users);
  raise notice 'Identity migration baseline: courses with created_by=%',
    (select count(*) from public.courses where created_by is not null);
end;
$$;

create table public.user_roles (
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('student', 'instructor', 'admin')),
  granted_at timestamptz not null default now(),
  granted_by uuid references auth.users (id) on delete set null,
  primary key (user_id, role)
);

create index user_roles_role_user_id_idx
  on public.user_roles (role, user_id);

alter table public.user_roles enable row level security;
revoke all on public.user_roles from public, anon, authenticated;
grant select on public.user_roles to authenticated;

create policy "Users can read their own roles"
  on public.user_roles
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create function public.has_role(p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_roles
    where user_id = (select auth.uid())
      and role = p_role
  );
$$;

revoke all on function public.has_role(text) from public, anon;
grant execute on function public.has_role(text) to authenticated;

create function public.get_my_roles()
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    array_agg(role order by role),
    '{}'::text[]
  )
  from public.user_roles
  where user_id = (select auth.uid());
$$;

revoke all on function public.get_my_roles() from public, anon;
grant execute on function public.get_my_roles() to authenticated;

create table public.user_role_audit_log (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  role text not null check (role in ('student', 'instructor', 'admin')),
  action text not null check (action in ('grant', 'revoke')),
  actor_id uuid,
  created_at timestamptz not null default now()
);

create index user_role_audit_log_user_created_idx
  on public.user_role_audit_log (user_id, created_at desc);

alter table public.user_role_audit_log enable row level security;
revoke all on public.user_role_audit_log from public, anon, authenticated;

create function public.audit_user_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.user_role_audit_log (user_id, role, action, actor_id)
    values (
      new.user_id,
      new.role,
      'grant',
      coalesce((select auth.uid()), new.granted_by)
    );
    return new;
  end if;

  insert into public.user_role_audit_log (user_id, role, action, actor_id)
  values (
    old.user_id,
    old.role,
    'revoke',
    coalesce((select auth.uid()), old.granted_by)
  );
  return old;
end;
$$;

revoke all on function public.audit_user_role_change() from public, anon, authenticated;

create trigger audit_user_role_insert
  after insert on public.user_roles
  for each row execute function public.audit_user_role_change();

create trigger audit_user_role_delete
  after delete on public.user_roles
  for each row execute function public.audit_user_role_change();

create table public.course_members (
  course_id uuid not null references public.courses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role text not null check (role in ('owner', 'instructor', 'assistant')),
  created_at timestamptz not null default now(),
  primary key (course_id, user_id)
);

create index course_members_user_course_idx
  on public.course_members (user_id, course_id);

alter table public.course_members enable row level security;
revoke all on public.course_members from public, anon, authenticated;
grant select on public.course_members to authenticated;

create policy "Users can read their own course memberships"
  on public.course_members
  for select
  to authenticated
  using (user_id = (select auth.uid()));

create function public.sync_course_owner_membership()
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
    on conflict (course_id, user_id) do nothing;
  end if;

  return new;
end;
$$;

revoke all on function public.sync_course_owner_membership() from public, anon, authenticated;

create trigger sync_course_owner_membership
  after insert or update of created_by on public.courses
  for each row execute function public.sync_course_owner_membership();

create table public.instructor_applications (
  id uuid primary key default gen_random_uuid(),
  applicant_id uuid not null references auth.users (id) on delete cascade,
  subjects text not null check (char_length(btrim(subjects)) between 1 and 160),
  experience text not null check (
    char_length(btrim(experience)) between 1 and 2000
  ),
  statement text not null check (char_length(btrim(statement)) between 1 and 4000),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  reviewed_by uuid references auth.users (id) on delete set null,
  reviewed_at timestamptz,
  reviewer_notes text check (
    reviewer_notes is null or char_length(btrim(reviewer_notes)) <= 2000
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status = 'pending' or reviewed_at is not null)
);

create unique index instructor_applications_active_user_idx
  on public.instructor_applications (applicant_id)
  where status in ('pending', 'approved');

create index instructor_applications_pending_created_idx
  on public.instructor_applications (created_at)
  where status = 'pending';

alter table public.instructor_applications enable row level security;
revoke all on public.instructor_applications from public, anon, authenticated;
grant select, insert on public.instructor_applications to authenticated;

create policy "Applicants can read their own applications"
  on public.instructor_applications
  for select
  to authenticated
  using (applicant_id = (select auth.uid()));

create policy "Users can submit their own instructor applications"
  on public.instructor_applications
  for insert
  to authenticated
  with check (
    applicant_id = (select auth.uid())
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and reviewer_notes is null
  );

create function public.prepare_instructor_application_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
begin
  if new.applicant_id is distinct from old.applicant_id
    or new.subjects is distinct from old.subjects
    or new.experience is distinct from old.experience
    or new.statement is distinct from old.statement
    or new.created_at is distinct from old.created_at
  then
    raise exception 'Application identity and statement are immutable';
  end if;

  if new.status is distinct from old.status then
    if old.status <> 'pending'
      or new.status not in ('approved', 'rejected')
    then
      raise exception 'Only pending applications can be reviewed';
    end if;

    if v_actor_id is not null then
      if not public.is_admin() then
        raise exception 'Only administrators can review instructor applications';
      end if;
      new.reviewed_by := v_actor_id;
    elsif new.reviewed_by is null or not exists (
      select 1
      from public.admin_users
      where user_id = new.reviewed_by
    ) then
      raise exception 'SQL review requires a valid administrator ID';
    end if;

    new.reviewed_at := now();
  elsif new.reviewed_by is distinct from old.reviewed_by
    or new.reviewed_at is distinct from old.reviewed_at
  then
    raise exception 'Review metadata is managed by the database';
  end if;

  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.prepare_instructor_application_update()
  from public, anon, authenticated;

create trigger prepare_instructor_application_update
  before update on public.instructor_applications
  for each row execute function public.prepare_instructor_application_update();

create function public.grant_instructor_role_on_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved' and old.status is distinct from 'approved' then
    insert into public.user_roles (user_id, role, granted_by)
    values (
      new.applicant_id,
      'instructor',
      coalesce((select auth.uid()), new.reviewed_by)
    )
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function public.grant_instructor_role_on_approval()
  from public, anon, authenticated;

create trigger grant_instructor_role_on_approval
  after update of status on public.instructor_applications
  for each row execute function public.grant_instructor_role_on_approval();

create function public.sync_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role in ('student', 'instructor') then
    insert into public.user_roles (user_id, role)
    values (new.id, new.role)
    on conflict (user_id, role) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function public.sync_profile_role() from public, anon, authenticated;

create trigger sync_profile_role_to_user_roles
  after insert or update of role on public.profiles
  for each row execute function public.sync_profile_role();

create function public.sync_admin_user_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.user_roles (user_id, role)
    values (new.user_id, 'admin')
    on conflict (user_id, role) do nothing;
    return new;
  end if;

  delete from public.user_roles
  where user_id = old.user_id
    and role = 'admin';
  return old;
end;
$$;

revoke all on function public.sync_admin_user_role() from public, anon, authenticated;

create trigger sync_admin_user_role_insert
  after insert on public.admin_users
  for each row execute function public.sync_admin_user_role();

create trigger sync_admin_user_role_delete
  after delete on public.admin_users
  for each row execute function public.sync_admin_user_role();

insert into public.user_roles (user_id, role)
select id, role
from public.profiles
where role in ('student', 'instructor')
on conflict (user_id, role) do nothing;

insert into public.user_roles (user_id, role)
select user_id, 'admin'
from public.admin_users
on conflict (user_id, role) do nothing;

insert into public.course_members (course_id, user_id, role)
select id, created_by, 'owner'
from public.courses
where created_by is not null
on conflict (course_id, user_id) do nothing;

do $$
declare
  v_row record;
begin
  for v_row in
    select p.role, count(*) as row_count
    from public.profiles as p
    where p.role not in ('student', 'instructor', 'admin')
      or (
        p.role = 'admin'
        and not exists (
          select 1
          from public.admin_users as au
          where au.user_id = p.id
        )
      )
    group by p.role
    order by p.role
  loop
    raise notice 'Manual role review required: profiles.role=%; rows=%',
      v_row.role,
      v_row.row_count;
  end loop;
end;
$$;

drop policy if exists "Admins can read contact messages"
  on public.contact_messages;

create policy "Admins can read contact messages"
  on public.contact_messages
  for select
  to authenticated
  using (public.is_admin());
