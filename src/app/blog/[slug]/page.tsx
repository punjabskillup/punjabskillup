import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogLoginHeader } from "@/components/blog-login-header";
import { PublicFooter } from "@/components/public-footer";
import { BreadcrumbJsonLd, JsonLd } from "@/components/json-ld";
import { MarkdownContent } from "@/components/markdown-content";
import { getPublishedBlogPost } from "@/lib/blog";
import { absoluteUrl, publicMetadata } from "@/lib/seo";
import { blogAbsoluteUrl } from "@/lib/blog-seo";

type PageProps = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPublishedBlogPost(slug);
  if (!post) return { title: "Article not found | PunjabSkillUp", robots: { index: false, follow: false } };
  const title = post.seo_title.trim() || `${post.title} | PunjabSkillUp`;
  const description = post.seo_description.trim() || post.excerpt;
  const base = publicMetadata(title, description, `/blog/${post.slug}`);
  const canonical = blogAbsoluteUrl(`/${post.slug}`);
  const image = post.hero_image_url
    ? post.hero_image_url.startsWith("/") ? absoluteUrl(post.hero_image_url) : post.hero_image_url
    : absoluteUrl("/opengraph-image");
  return {
    ...base,
    alternates: { canonical },
    authors: post.author_name ? [{ name: post.author_name }] : undefined,
    openGraph: { ...base.openGraph, type: "article", url: canonical, publishedTime: post.published_at ?? undefined, modifiedTime: post.updated_at, authors: post.author_name ? [post.author_name] : undefined, images: [{ url: image, alt: post.hero_image_alt || post.title }] },
    twitter: { ...base.twitter, images: [image] },
  };
}

export default async function BlogArticlePage({ params }: PageProps) {
  const { slug } = await params;
  const post = await getPublishedBlogPost(slug);
  if (!post) notFound();
  const published = post.published_at ?? post.created_at;
  const image = post.hero_image_url
    ? post.hero_image_url.startsWith("/") ? absoluteUrl(post.hero_image_url) : post.hero_image_url
    : undefined;

  return (
    <>
      <BlogLoginHeader />
      <main className="blog-public-page blog-article-page">
        <BreadcrumbJsonLd items={[{ name: "Home", path: "/" }, { name: "Blog", path: "/blog", url: blogAbsoluteUrl("/") }, { name: post.title, path: `/blog/${post.slug}`, url: blogAbsoluteUrl(`/${post.slug}`) }]} />
        <JsonLd data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.seo_description.trim() || post.excerpt,
          mainEntityOfPage: blogAbsoluteUrl(`/${post.slug}`),
          datePublished: published,
          dateModified: post.updated_at,
          author: { "@type": "Person", name: post.author_name, ...(post.author_bio ? { description: post.author_bio } : {}) },
          publisher: {
            "@type": "Organization",
            name: "PunjabSkillUp",
            url: absoluteUrl("/"),
            logo: { "@type": "ImageObject", url: absoluteUrl("/punjabskillup_logo.png") },
          },
          ...(image ? { image: [image] } : {}),
          articleSection: post.category,
          keywords: post.tags,
        }} />
        <article>
          <header className="blog-article-header">
            <Link className="blog-back-link" href="/blog">← All guides</Link>
            <span className="blog-card-category">{post.category}</span>
            <h1>{post.title}</h1>
            <p className="blog-article-excerpt">{post.excerpt}</p>
            <div className="blog-article-byline"><span>By <strong>{post.author_name}</strong></span><time dateTime={published}>Published {new Date(published).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" })}</time>{new Date(post.updated_at).getTime() > new Date(published).getTime() && <time dateTime={post.updated_at}>Updated {new Date(post.updated_at).toLocaleDateString("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" })}</time>}</div>
          </header>
          {post.hero_image_url && <figure className="blog-article-hero-image"><img src={post.hero_image_url} alt={post.hero_image_alt || post.title} fetchPriority="high" /></figure>}
          <div className="blog-article-layout">
            <MarkdownContent source={post.body_markdown} />
            <aside className="blog-article-author"><h2>About the author</h2><strong>{post.author_name}</strong>{post.author_bio && <p>{post.author_bio}</p>}{post.reviewer_name && <div className="blog-reviewer"><span>Reviewed by</span><strong>{post.reviewer_name}</strong>{post.reviewer_bio && <p>{post.reviewer_bio}</p>}</div>}</aside>
          </div>
          {post.tags?.length > 0 && <ul className="blog-tags" aria-label="Article topics">{post.tags.map((tag) => <li key={tag}>{tag}</li>)}</ul>}
        </article>
      </main>
      <PublicFooter />
    </>
  );
}
