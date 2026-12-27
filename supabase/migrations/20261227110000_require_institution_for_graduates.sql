alter table public.instructor_applications
  drop constraint instructor_applications_education_details;

alter table public.instructor_applications
  add constraint instructor_applications_education_details
  check (
    is_graduate is null
    or (is_graduate and is_student is null)
    or (
      not is_graduate
      and is_student is not null
      and ((is_student and college_name is not null) or (not is_student and college_name is null))
    )
  );

drop policy "Users can submit their own instructor applications"
  on public.instructor_applications;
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
    and (is_graduate is not true or college_name is not null)
  );

drop policy "Guests can submit instructor applications"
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
    and (is_graduate is not true or college_name is not null)
  );
