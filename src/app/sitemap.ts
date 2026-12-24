import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";

const publicPaths = [
  "/",
  "/about",
  "/how-it-works",
  "/teach",
  "/contact",
  "/topics/ai-and-ml",
  "/topics/web-development",
  "/terms",
  "/privacy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const lastModified = new Date();
  const staticPages = publicPaths.map((path) => ({
    url: absoluteUrl(path),
    lastModified,
  }));
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_published_course_catalog");
  if (error) {
    console.error("Could not load published courses for sitemap.", error.message);
    return staticPages;
  }

  const courses = (data ?? []) as PublishedCourseCatalogEntry[];
  return [
    ...staticPages,
    ...courses.map((course) => ({
      url: absoluteUrl(`/courses/${course.slug}`),
      lastModified: new Date(course.created_at),
    })),
  ];
}
