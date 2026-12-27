import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";
import { blogAbsoluteUrl } from "@/lib/blog-seo";

const publicPaths = [
  "/",
  "/about",
  "/how-it-works",
  "/teach",
  "/contact",
  "/topics/ai-and-ml",
  "/terms",
  "/privacy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const hostname = (await headers()).get("host")?.split(":")[0].toLowerCase();
  const isBlogHost = hostname === "blogs.punjabskillup.in";
  const lastModified = new Date();
  const staticPages = publicPaths.map((path) => ({
    url: absoluteUrl(path),
    lastModified,
  }));
  const supabase = await createClient();
  const { data: blogPosts, error: blogError } = await supabase.from("blog_posts")
    .select("slug,updated_at")
    .eq("status", "published");
  if (blogError) {
    console.error("Could not load published blog posts for sitemap.", blogError.message);
  }
  const latestBlogUpdate = (blogPosts ?? []).reduce(
    (latest, post) => {
      const updatedAt = new Date(post.updated_at);
      return updatedAt > latest ? updatedAt : latest;
    },
    new Date(0),
  );
  const blogIndexLastModified = latestBlogUpdate.getTime() ? latestBlogUpdate : lastModified;
  if (isBlogHost) {
    return [
      { url: blogAbsoluteUrl("/"), lastModified: blogIndexLastModified },
      ...(blogPosts ?? []).map((post) => ({
        url: blogAbsoluteUrl(`/${post.slug}`),
        lastModified: new Date(post.updated_at),
      })),
    ];
  }
  const { data, error } = await supabase.rpc("get_published_course_catalog");
  if (error) {
    console.error("Could not load published courses for sitemap.", error.message);
    return [
      ...staticPages,
      {
        url: blogAbsoluteUrl("/"),
        lastModified: blogIndexLastModified,
      },
      ...(blogPosts ?? []).map((post) => ({
        url: blogAbsoluteUrl(`/${post.slug}`),
        lastModified: new Date(post.updated_at),
      })),
    ];
  }

  const courses = (data ?? []) as PublishedCourseCatalogEntry[];
  return [
    ...staticPages,
    {
      url: blogAbsoluteUrl("/"),
      lastModified: blogIndexLastModified,
    },
    ...courses.map((course) => ({
      url: absoluteUrl(`/courses/${course.slug}`),
      lastModified: new Date(course.created_at),
    })),
    ...(blogPosts ?? []).map((post) => ({
      url: blogAbsoluteUrl(`/${post.slug}`),
      lastModified: new Date(post.updated_at),
    })),
  ];
}
