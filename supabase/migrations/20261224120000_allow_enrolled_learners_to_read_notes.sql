create policy "Enrolled learners can read published course notes"
  on public.notes
  for select
  to authenticated
  using (
    is_published
    and (
      is_free
      or (
        course_id is not null
        and exists (
          select 1
          from public.enrollments
          where enrollments.user_id = (select auth.uid())
            and enrollments.course_id = notes.course_id
        )
      )
    )
  );
