import "server-only";
import { createClient } from "@/lib/supabase/server";

export type BlogPost = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  body_markdown: string;
  category: string;
  tags: string[];
  target_keyword: string;
  author_name: string;
  author_bio: string;
  reviewer_name: string;
  reviewer_bio: string;
  hero_image_url: string | null;
  hero_image_alt: string;
  seo_title: string;
  seo_description: string;
  status: "draft" | "published" | "archived";
  published_at: string | null;
  created_at: string;
  updated_at: string;
};

export async function getPublishedBlogPosts() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("blog_posts")
    .select("id,title,slug,excerpt,category,tags,author_name,hero_image_url,hero_image_alt,published_at,updated_at")
    .eq("status", "published")
    .order("published_at", { ascending: false });
  if (error) {
    console.error("Could not load published blog posts.", error.message);
    return [];
  }
  return data ?? [];
}

export async function getPublishedBlogPost(slug: string): Promise<BlogPost | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("blog_posts")
    .select("*").eq("slug", slug).eq("status", "published").maybeSingle();
  if (error) {
    console.error("Could not load published blog post.", error.message);
    return null;
  }
  return data as BlogPost | null;
}
