create table public.blog_posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 8 and 160),
  slug text not null unique check (
    slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
    and length(slug) <= 120
    and slug not in (
      'about', 'account', 'api', 'auth', 'blog', 'certificates', 'contact',
      'courses', 'dashboard', 'explore', 'free-lectures', 'how-it-works',
      'instructor', 'manage', 'notes', 'opengraph-image', 'privacy', 'teach',
      'terms', 'topics', 'user-info', 'verify'
    )
  ),
  excerpt text not null default '' check (length(excerpt) <= 320),
  body_markdown text not null default '',
  category text not null default '',
  tags text[] not null default '{}',
  target_keyword text not null default '',
  audience text not null default '',
  reader_goal text not null default '',
  unique_angle text not null default '',
  source_notes text not null default '',
  author_name text not null default '',
  author_bio text not null default '',
  reviewer_name text not null default '',
  reviewer_bio text not null default '',
  hero_image_url text,
  hero_image_alt text not null default '',
  seo_title text not null default '' check (length(seo_title) <= 70),
  seo_description text not null default '' check (length(seo_description) <= 170),
  status text not null default 'draft' check (status in ('draft', 'published', 'archived')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint blog_posts_publish_ready check (
    status <> 'published' or (
      length(trim(title)) >= 8
      and length(trim(excerpt)) >= 40
      and length(trim(body_markdown)) >= 200
      and length(trim(category)) > 0
      and length(trim(author_name)) > 0
      and published_at is not null
    )
  )
);

create index blog_posts_published_at_idx
  on public.blog_posts (published_at desc)
  where status = 'published';
create index blog_posts_category_published_idx
  on public.blog_posts (category, published_at desc)
  where status = 'published';

alter table public.blog_posts enable row level security;
grant select on public.blog_posts to anon, authenticated;
grant insert, update, delete on public.blog_posts to authenticated;

create policy "Anyone can read published blog posts"
  on public.blog_posts for select to anon, authenticated
  using (status = 'published');
create policy "Admins can read all blog posts"
  on public.blog_posts for select to authenticated
  using (public.is_admin());
create policy "Admins can create blog posts"
  on public.blog_posts for insert to authenticated
  with check (public.is_admin());
create policy "Admins can update blog posts"
  on public.blog_posts for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "Admins can delete blog posts"
  on public.blog_posts for delete to authenticated
  using (public.is_admin());

create or replace function public.set_blog_post_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger blog_posts_set_updated_at
  before update on public.blog_posts
  for each row execute function public.set_blog_post_updated_at();
