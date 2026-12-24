alter table public.instructor_applications
  add column full_name text,
  add column email text,
  add column phone text,
  add column city text,
  add column is_graduate boolean,
  add column is_student boolean,
  add column college_name text;

alter table public.instructor_applications
  add constraint instructor_applications_full_name_length
    check (full_name is null or char_length(btrim(full_name)) between 1 and 120),
  add constraint instructor_applications_email_length
    check (email is null or char_length(btrim(email)) between 3 and 254),
  add constraint instructor_applications_phone_length
    check (phone is null or char_length(btrim(phone)) between 10 and 16),
  add constraint instructor_applications_city_length
    check (city is null or char_length(btrim(city)) between 1 and 100),
  add constraint instructor_applications_college_name_length
    check (college_name is null or char_length(btrim(college_name)) between 1 and 180),
  add constraint instructor_applications_education_details
    check (
      is_graduate is null
      or (is_graduate and is_student is null and college_name is null)
      or (
        not is_graduate
        and is_student is not null
        and ((is_student and college_name is not null) or (not is_student and college_name is null))
      )
    );
