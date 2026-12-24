create table public.course_enrollment_requests (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  learner_name text not null check (length(trim(learner_name)) between 2 and 120),
  phone text not null check (phone ~ '^\+?[0-9][0-9 ()-]{7,18}$'),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'enrolled')),
  learner_email text,
  enrolled_user_id uuid references auth.users (id) on delete set null,
  reviewed_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  check (
    (status = 'pending' and learner_email is null and enrolled_user_id is null)
    or (status = 'approved' and learner_email is not null and enrolled_user_id is null)
    or (status = 'enrolled' and learner_email is not null and enrolled_user_id is not null)
  )
);

create index course_enrollment_requests_course_created_idx
  on public.course_enrollment_requests (course_id, created_at desc);
create index course_enrollment_requests_email_status_idx
  on public.course_enrollment_requests (learner_email, status)
  where status = 'approved';

alter table public.course_enrollment_requests enable row level security;
revoke all on public.course_enrollment_requests from public, anon, authenticated;
grant insert (course_id, learner_name, phone)
  on public.course_enrollment_requests to anon, authenticated;
grant select (id, course_id, learner_name, phone, status, created_at, reviewed_at)
  on public.course_enrollment_requests to authenticated;
grant all on public.course_enrollment_requests to service_role;

create function public.can_request_course_enrollment(p_course_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.courses c
    where c.id = p_course_id
      and c.is_published
  );
$$;

revoke all on function public.can_request_course_enrollment(uuid)
  from public, anon, authenticated;
grant execute on function public.can_request_course_enrollment(uuid)
  to anon, authenticated;

create policy "Anyone can request a published course"
  on public.course_enrollment_requests
  for insert
  to anon, authenticated
  with check (
    length(trim(learner_name)) between 2 and 120
    and phone ~ '^\+?[0-9][0-9 ()-]{7,18}$'
    and status = 'pending'
    and learner_email is null
    and enrolled_user_id is null
    and public.can_request_course_enrollment(course_id)
  );

create policy "Admins and course members can review enrollment requests"
  on public.course_enrollment_requests
  for select
  to authenticated
  using (
    public.is_admin()
    or exists (
      select 1
      from public.course_members cm
      where cm.course_id = course_enrollment_requests.course_id
        and cm.user_id = (select auth.uid())
    )
  );

create function public.resolve_course_enrollment_request(
  p_request_id uuid,
  p_email text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.course_enrollment_requests%rowtype;
  matched_user_id uuid;
  normalized_email text := lower(trim(coalesce(p_email, '')));
begin
  if not public.is_admin() then
    raise exception 'Admin access required';
  end if;

  if normalized_email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    return 'invalid_email';
  end if;

  select *
  into request_row
  from public.course_enrollment_requests
  where id = p_request_id
  for update;

  if not found then
    return 'request_not_found';
  end if;
  if request_row.status = 'enrolled' then
    return 'already_enrolled';
  end if;

  select u.id
  into matched_user_id
  from auth.users u
  where lower(u.email) = normalized_email
  limit 1;

  if matched_user_id is null then
    update public.course_enrollment_requests
    set status = 'approved',
        learner_email = normalized_email,
        reviewed_by = (select auth.uid()),
        reviewed_at = now()
    where id = request_row.id;
    return 'approved';
  end if;

  insert into public.enrollments (user_id, course_id)
  values (matched_user_id, request_row.course_id)
  on conflict (user_id, course_id) do nothing;

  update public.course_enrollment_requests
  set status = 'enrolled',
      learner_email = normalized_email,
      enrolled_user_id = matched_user_id,
      reviewed_by = (select auth.uid()),
      reviewed_at = now()
  where id = request_row.id;

  return 'enrolled';
end;
$$;

revoke all on function public.resolve_course_enrollment_request(uuid, text)
  from public, anon;
grant execute on function public.resolve_course_enrollment_request(uuid, text)
  to authenticated;

create function public.enroll_approved_course_requests_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row record;
begin
  if new.email is null then
    return new;
  end if;

  for request_row in
    select id, course_id
    from public.course_enrollment_requests
    where status = 'approved'
      and learner_email = lower(new.email)
    for update
  loop
    insert into public.enrollments (user_id, course_id)
    values (new.id, request_row.course_id)
    on conflict (user_id, course_id) do nothing;

    update public.course_enrollment_requests
    set status = 'enrolled',
        enrolled_user_id = new.id
    where id = request_row.id;
  end loop;

  return new;
end;
$$;

revoke all on function public.enroll_approved_course_requests_for_new_user()
  from public, anon, authenticated;

create trigger auth_user_enroll_approved_course_requests
  after insert on auth.users
  for each row execute function public.enroll_approved_course_requests_for_new_user();
