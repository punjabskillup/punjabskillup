"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { consumeAdminRateLimit } from "@/lib/admin/rate-limit";
import { requireAdmin } from "@/lib/auth/require-admin";

const idSchema = z.string().uuid();
const reservedBlogSlugs = new Set([
  "about", "account", "api", "auth", "blog", "certificates", "contact",
  "courses", "dashboard", "explore", "free-lectures", "how-it-works",
  "instructor", "manage", "notes", "opengraph-image", "privacy", "teach",
  "terms", "topics", "user-info", "verify",
]);
const slugSchema = z.string().trim().min(1).max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .refine((slug) => !reservedBlogSlugs.has(slug));
const fieldsSchema = z.object({
  title: z.string().trim().min(8).max(160),
  slug: slugSchema,
  excerpt: z.string().trim().max(320),
  bodyMarkdown: z.string().trim().max(100_000),
  category: z.string().trim().max(80),
  tags: z.string().trim().max(500),
  targetKeyword: z.string().trim().max(120),
  audience: z.string().trim().max(300),
  readerGoal: z.string().trim().max(500),
  uniqueAngle: z.string().trim().max(500),
  sourceNotes: z.string().trim().max(10_000),
  authorName: z.string().trim().max(100),
  authorBio: z.string().trim().max(500),
  reviewerName: z.string().trim().max(100),
  reviewerBio: z.string().trim().max(500),
  heroImageUrl: z.string().trim().max(1000).refine((value) => {
    if (!value) return true;
    if (value.startsWith("/")) return !value.startsWith("//") && !value.includes("\\");
    try {
      return ["http:", "https:"].includes(new URL(value).protocol);
    } catch {
      return false;
    }
  }),
  heroImageAlt: z.string().trim().max(240),
  seoTitle: z.string().trim().max(70),
  seoDescription: z.string().trim().max(170),
  status: z.enum(["draft", "published", "archived"]),
});

function value(formData: FormData, name: string) {
  const item = formData.get(name);
  return typeof item === "string" ? item : "";
}

function parseFields(formData: FormData) {
  return fieldsSchema.safeParse({
    title: value(formData, "title"),
    slug: value(formData, "slug"),
    excerpt: value(formData, "excerpt"),
    bodyMarkdown: value(formData, "body_markdown"),
    category: value(formData, "category"),
    tags: value(formData, "tags"),
    targetKeyword: value(formData, "target_keyword"),
    audience: value(formData, "audience"),
    readerGoal: value(formData, "reader_goal"),
    uniqueAngle: value(formData, "unique_angle"),
    sourceNotes: value(formData, "source_notes"),
    authorName: value(formData, "author_name"),
    authorBio: value(formData, "author_bio"),
    reviewerName: value(formData, "reviewer_name"),
    reviewerBio: value(formData, "reviewer_bio"),
    heroImageUrl: value(formData, "hero_image_url"),
    heroImageAlt: value(formData, "hero_image_alt"),
    seoTitle: value(formData, "seo_title"),
    seoDescription: value(formData, "seo_description"),
    status: value(formData, "status"),
  });
}

function makeSlug(title: string) {
  return title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    .slice(0, 100) || `article-${crypto.randomUUID().slice(0, 8)}`;
}

function revalidateBlog(slug?: string) {
  revalidatePath("/blog");
  revalidatePath("/sitemap.xml");
  if (slug) revalidatePath(`/blog/${slug}`);
}

export async function createBlogPostAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const title = value(formData, "title").trim();
  if (title.length < 8 || title.length > 160) redirect("/manage/blog/new?error=invalid");
  if (!(await consumeAdminRateLimit(supabase, "admin-actions"))) {
    redirect("/manage/blog/new?error=unavailable");
  }

  const { data, error } = await supabase.from("blog_posts").insert({
    title,
    slug: `${makeSlug(title)}-${crypto.randomUUID().slice(0, 5)}`,
    status: "draft",
  }).select("id").single();

  if (error || !data) {
    console.error("Admin blog post creation failed.", error?.message);
    redirect("/manage/blog/new?error=save");
  }
  revalidateBlog();
  redirect(`/manage/blog/${data.id}`);
}

export async function updateBlogPostAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const postId = idSchema.safeParse(value(formData, "post_id"));
  if (!postId.success) redirect("/manage/blog?error=invalid");
  const route = `/manage/blog/${postId.data}`;
  if (!(await consumeAdminRateLimit(supabase, "admin-actions"))) {
    redirect(`${route}?error=unavailable`);
  }
  const parsed = parseFields(formData);
  if (!parsed.success) redirect(`${route}?error=invalid`);

  const currentResult = await supabase.from("blog_posts")
    .select("slug,published_at").eq("id", postId.data).maybeSingle();
  if (currentResult.error || !currentResult.data) {
    console.error("Admin blog post lookup failed.", currentResult.error?.message);
    redirect(`${route}?error=save`);
  }

  const fields = parsed.data;
  if (currentResult.data.published_at && fields.slug !== currentResult.data.slug) {
    redirect(`${route}?error=slug-locked`);
  }
  const { data, error } = await supabase.from("blog_posts").update({
    title: fields.title,
    slug: fields.slug,
    excerpt: fields.excerpt,
    body_markdown: fields.bodyMarkdown,
    category: fields.category,
    tags: fields.tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 20),
    target_keyword: fields.targetKeyword,
    audience: fields.audience,
    reader_goal: fields.readerGoal,
    unique_angle: fields.uniqueAngle,
    source_notes: fields.sourceNotes,
    author_name: fields.authorName,
    author_bio: fields.authorBio,
    reviewer_name: fields.reviewerName,
    reviewer_bio: fields.reviewerBio,
    hero_image_url: fields.heroImageUrl || null,
    hero_image_alt: fields.heroImageAlt,
    seo_title: fields.seoTitle,
    seo_description: fields.seoDescription,
    status: fields.status,
    published_at: fields.status === "published"
      ? currentResult.data.published_at ?? new Date().toISOString()
      : currentResult.data.published_at,
  }).eq("id", postId.data).select("id").maybeSingle();

  if (error || !data) {
    console.error("Admin blog post update failed.", error?.message);
    const reason = error?.code === "23505" ? "slug" : error?.code === "23514" ? "publish" : "save";
    redirect(`${route}?error=${reason}`);
  }
  revalidateBlog(currentResult.data.slug);
  revalidateBlog(fields.slug);
  redirect(`${route}?saved=1`);
}
