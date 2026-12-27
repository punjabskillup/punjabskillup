import type { Metadata } from "next";
import Link from "next/link";
import { BlogLoginHeader } from "@/components/blog-login-header";
import { PublicFooter } from "@/components/public-footer";
import { publicMetadata } from "@/lib/seo";
import { getPublishedBlogPosts } from "@/lib/blog";
import { blogAbsoluteUrl } from "@/lib/blog-seo";

const description = "Practical, carefully reviewed guides to programming, AI, digital skills, and career growth from PunjabSkillUp.";
const blogMetadata = publicMetadata("Learning Guides and Articles | PunjabSkillUp", description, "/blog");
export const metadata: Metadata = {
  ...blogMetadata,
  alternates: { canonical: blogAbsoluteUrl("/") },
  openGraph: { ...blogMetadata.openGraph, url: blogAbsoluteUrl("/") },
};

export default async function BlogIndexPage() {
  const posts = await getPublishedBlogPosts();
  return (
    <>
      <BlogLoginHeader />
      <main className="blog-public-page">
        <header className="blog-index-hero">
          <span className="blog-eyebrow">PunjabSkillUp Guides</span>
          <h1>Learn practical skills for your next step</h1>
          <p>Explore clear, useful guides on programming, AI, digital skills, and career growth.</p>
        </header>
        {posts.length ? (
          <section aria-labelledby="blog-latest-heading">
            <h2 className="blog-section-heading" id="blog-latest-heading">Latest guides</h2>
            <div className="blog-card-grid">
            {posts.map((post) => (
              <article className="blog-card" key={post.id}>
                {post.hero_image_url && <Link className="blog-card-image" href={`/blog/${post.slug}`} tabIndex={-1} aria-hidden="true"><img src={post.hero_image_url} alt="" loading="lazy" /></Link>}
                <div className="blog-card-copy">
                  <span className="blog-card-category">{post.category}</span>
                  <h2><Link href={`/blog/${post.slug}`}>{post.title}</Link></h2>
                  <p>{post.excerpt}</p>
                  <div className="blog-card-byline"><span>{post.author_name}</span><time dateTime={post.published_at ?? undefined}>{post.published_at ? new Date(post.published_at).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }) : ""}</time></div>
                  <Link className="blog-read-link" href={`/blog/${post.slug}`}>Read guide <span aria-hidden="true">→</span></Link>
                </div>
              </article>
            ))}
            </div>
          </section>
        ) : (
          <section className="blog-empty-state"><h2>New learning guides are on the way</h2><p>We’re preparing practical articles to help you learn and grow.</p></section>
        )}
      </main>
      <PublicFooter />
    </>
  );
}
