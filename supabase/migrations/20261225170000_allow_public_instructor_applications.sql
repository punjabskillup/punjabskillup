-- Allow prospective instructors to submit an application before creating an account.
alter table public.instructor_applications
  alter column applicant_id drop not null;

grant insert on public.instructor_applications to anon;

drop policy if exists "Guests can submit instructor applications"
  on public.instructor_applications;
create policy "Guests can submit instructor applications"
  on public.instructor_applications
  for insert
  to anon
  with check (
    applicant_id is null
    and status = 'pending'
    and reviewed_by is null
    and reviewed_at is null
    and reviewer_notes is null
  );

-- Guest applications can be reviewed, but only account-linked applications can
-- grant an instructor role automatically on approval.
create or replace function public.grant_instructor_role_on_approval()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'approved'
    and old.status is distinct from 'approved'
    and new.applicant_id is not null then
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
