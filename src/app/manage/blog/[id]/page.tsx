import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ManagePage } from "@/components/manage-page";
import { updateBlogPostAction } from "@/app/manage/blog/actions";
import { requireAdmin } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Edit blog article | PunjabSkillUp", robots: { index: false, follow: false } };

export default function EditBlogPostPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  return <Suspense fallback={<ManagePage><p className="manage-muted">Loading article editor...</p></ManagePage>}><EditBlogPostContent params={params} searchParams={searchParams} /></Suspense>;
}

async function EditBlogPostContent({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  await connection();
  const { supabase } = await requireAdmin();
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const { data: post, error } = await supabase.from("blog_posts").select("*").eq("id", id).maybeSingle();
  if (error) {
    return <ManagePage><p className="manage-message" role="alert">Article details could not be loaded.</p><Link className="manage-secondary-link" href="/manage/blog">Back to blog</Link></ManagePage>;
  }
  if (!post) notFound();

  const errorMessage = query.error === "invalid"
    ? "Check the title, slug, URL fields, and character limits, then save again."
    : query.error === "slug"
      ? "That URL is already used by another article. Choose a unique slug."
      : query.error === "slug-locked"
        ? "This article has been published before, so its URL is locked to protect existing search links."
        : query.error === "publish"
          ? "The article could not be published. Add a summary of at least 40 characters, at least 200 characters of article content, a category, and an author."
          : query.error === "unavailable"
            ? "Please wait a moment before saving again."
            : query.error
              ? "The article could not be saved. Check that the blog migration has been applied, then try again."
              : "";

  return (
    <ManagePage>
      <header className="manage-heading blog-editor-heading">
        <span className="manage-eyebrow">ARTICLE EDITOR</span>
        <h1>{post.title}</h1>
        <p>Draft and edit helpful content. Search metadata describes the page; it does not replace clear, original writing.</p>
        <Link className="manage-secondary-link" href="/manage/blog">← All articles</Link>
        {post.status === "published" && <Link className="manage-secondary-link" href={`/blog/${post.slug}`} target="_blank">View published article ↗</Link>}
      </header>
      {query.saved && <p className="manage-message is-success" role="status">Article saved.</p>}
      {errorMessage && <p className="manage-message" role="alert">{errorMessage}</p>}

      <form action={updateBlogPostAction} className="manage-form blog-editor-form">
        <input type="hidden" name="post_id" value={post.id} />
        <section className="blog-editor-section" aria-labelledby="blog-content-heading">
          <div className="blog-editor-section-heading"><h2 id="blog-content-heading">Article content</h2><p>Use Markdown headings, lists, links, and code fences. Keep examples original and cite reliable sources in the article.</p></div>
          <label className="manage-field">Title<input name="title" type="text" required minLength={8} maxLength={160} defaultValue={post.title} /></label>
          <label className="manage-field">URL slug<div className="blog-slug-field"><span>blogs.punjabskillup.in/</span><input name="slug" type="text" required pattern="[a-z0-9]+(-[a-z0-9]+)*" maxLength={120} defaultValue={post.slug} readOnly={Boolean(post.published_at)} /></div><span className="manage-field-hint">Use lowercase words separated by hyphens. The URL locks after first publication to protect existing links.</span></label>
          <label className="manage-field">Short summary<textarea name="excerpt" rows={3} maxLength={320} defaultValue={post.excerpt} placeholder="Explain what the reader will learn and who this guide is for." /><span className="manage-field-hint">Shown on the blog listing and used as the default search description.</span></label>
          <label className="manage-field">Article body<textarea className="blog-markdown-input" name="body_markdown" rows={24} maxLength={100000} defaultValue={post.body_markdown} placeholder={'## What you will learn\n\nStart with a direct answer to the reader’s question.\n\n## Step-by-step guide\n\nAdd original examples, practical details, and sources.'} /><span className="manage-field-hint">Use ## for main sections, ### for subsections, - for lists, and ``` for code blocks. Do not paste content from other sites.</span></label>
        </section>

        <section className="blog-editor-section" aria-labelledby="blog-trust-heading">
          <div className="blog-editor-section-heading"><h2 id="blog-trust-heading">Topic and authorship</h2><p>Clear subject areas and real author information help readers understand the article’s context and responsibility.</p></div>
          <div className="blog-editor-grid">
            <label className="manage-field">Category<input name="category" type="text" maxLength={80} defaultValue={post.category} placeholder="e.g. Programming" /></label>
            <label className="manage-field">Tags, comma separated<input name="tags" type="text" maxLength={500} defaultValue={(post.tags ?? []).join(", ")} placeholder="Python, beginners, projects" /></label>
            <label className="manage-field">Author name<input name="author_name" type="text" maxLength={100} defaultValue={post.author_name} /></label>
            <label className="manage-field">Author bio<textarea name="author_bio" rows={3} maxLength={500} defaultValue={post.author_bio} /></label>
            <label className="manage-field">Reviewer name<input name="reviewer_name" type="text" maxLength={100} defaultValue={post.reviewer_name} /></label>
            <label className="manage-field">Reviewer bio<textarea name="reviewer_bio" rows={3} maxLength={500} defaultValue={post.reviewer_bio} /></label>
            <label className="manage-field">Article image URL<input name="hero_image_url" type="text" maxLength={1000} defaultValue={post.hero_image_url ?? ""} placeholder="https://… or /images/…" /></label>
            <label className="manage-field">Image description (alt text)<input name="hero_image_alt" type="text" maxLength={240} defaultValue={post.hero_image_alt} /></label>
          </div>
        </section>

        <section className="blog-editor-section" aria-labelledby="blog-brief-heading">
          <div className="blog-editor-section-heading"><h2 id="blog-brief-heading">Editorial brief and sources</h2><p>Record the reader’s need and the evidence behind the article. These fields stay in the admin workspace and can later guide an AI draft for human review.</p></div>
          <div className="blog-editor-grid">
            <label className="manage-field">Intended reader<input name="audience" type="text" maxLength={300} defaultValue={post.audience} placeholder="Who is this guide for?" /></label>
            <label className="manage-field">Reader outcome<input name="reader_goal" type="text" maxLength={500} defaultValue={post.reader_goal} placeholder="What should they be able to do after reading?" /></label>
            <label className="manage-field">Original angle<input name="unique_angle" type="text" maxLength={500} defaultValue={post.unique_angle} placeholder="What useful experience, example, or insight makes this guide distinct?" /></label>
            <label className="manage-field">Sources and research notes<textarea name="source_notes" rows={6} maxLength={10000} defaultValue={post.source_notes} placeholder="Add source URLs and the facts each one supports. Verify sources before publishing." /></label>
          </div>
        </section>

        <section className="blog-editor-section" aria-labelledby="blog-search-heading">
          <div className="blog-editor-section-heading"><h2 id="blog-search-heading">Search appearance</h2><p>Use a concise, accurate title and description that match the visible article. Google may choose different text for its results.</p></div>
          <div className="blog-editor-grid">
            <label className="manage-field">SEO title<input name="seo_title" type="text" maxLength={70} defaultValue={post.seo_title} placeholder="Leave blank to use the article title" /><span className="manage-field-hint">Up to 70 characters.</span></label>
            <label className="manage-field">SEO description<textarea name="seo_description" rows={3} maxLength={170} defaultValue={post.seo_description} placeholder="Leave blank to use the article summary." /><span className="manage-field-hint">Up to 170 characters.</span></label>
            <label className="manage-field">Primary query (editorial planning)<input name="target_keyword" type="text" maxLength={120} defaultValue={post.target_keyword} placeholder="The question this article answers" /><span className="manage-field-hint">Internal planning field; it is not added as hidden keyword metadata.</span></label>
            <label className="manage-field">Publication status<select name="status" defaultValue={post.status}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select><span className="manage-field-hint">Publishing requires a 40+ character summary, 200+ character body, category, and author.</span></label>
          </div>
        </section>

        <div className="blog-editor-submit"><button className="manage-primary-button" type="submit">Save article</button><span>Publishing makes this article public and eligible for indexing. Search engines decide when and where it appears.</span></div>
      </form>
    </ManagePage>
  );
}
