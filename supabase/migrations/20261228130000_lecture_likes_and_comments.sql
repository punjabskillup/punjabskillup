create table public.lecture_likes (
  lecture_id uuid not null references public.lectures (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (lecture_id, user_id)
);

create index lecture_likes_user_idx on public.lecture_likes (user_id, lecture_id);

create table public.lecture_comments (
  id uuid primary key default gen_random_uuid(),
  lecture_id uuid not null references public.lectures (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  author_name text not null check (length(trim(author_name)) between 1 and 120),
  body text not null check (length(trim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index lecture_comments_timeline_idx
  on public.lecture_comments (lecture_id, created_at desc, id desc);

create or replace function public.set_lecture_comment_author_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.author_name := coalesce(
    (select nullif(trim(p.full_name), '') from public.profiles p where p.id = new.user_id),
    'Learner'
  );
  return new;
end;
$$;

revoke all on function public.set_lecture_comment_author_name() from public, anon, authenticated;
create trigger lecture_comments_set_author_name
  before insert on public.lecture_comments
  for each row execute function public.set_lecture_comment_author_name();

create or replace function public.can_use_lecture_community(p_lecture_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select auth.uid()) is not null
    and exists (
      select 1
      from public.lectures l
      join public.courses c on c.id = l.course_id
      where l.id = p_lecture_id
        and (
          public.can_access_course_content(l.course_id)
          or (
            c.is_published
            and l.is_published
            and (
              l.is_free
              or exists (
                select 1
                from public.enrollments e
                where e.user_id = (select auth.uid())
                  and e.course_id = l.course_id
              )
            )
          )
        )
    );
$$;

revoke all on function public.can_use_lecture_community(uuid) from public, anon;
grant execute on function public.can_use_lecture_community(uuid) to authenticated;

alter table public.lecture_likes enable row level security;
alter table public.lecture_comments enable row level security;

revoke all on public.lecture_likes, public.lecture_comments from public, anon, authenticated;
grant select, insert, delete on public.lecture_likes to authenticated;
grant select, insert, delete on public.lecture_comments to authenticated;

create policy "Course learners and editors can read lecture likes"
  on public.lecture_likes for select to authenticated
  using (public.can_use_lecture_community(lecture_id));
create policy "Course learners and editors can like lectures"
  on public.lecture_likes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.can_use_lecture_community(lecture_id)
  );
create policy "Learners can remove their own lecture likes"
  on public.lecture_likes for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Course learners and editors can read lecture comments"
  on public.lecture_comments for select to authenticated
  using (public.can_use_lecture_community(lecture_id));
create policy "Course learners and editors can comment on lectures"
  on public.lecture_comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and public.can_use_lecture_community(lecture_id)
  );
create policy "Learners can delete their own lecture comments"
  on public.lecture_comments for delete to authenticated
  using (user_id = (select auth.uid()));
