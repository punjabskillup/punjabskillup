import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ManagePage } from "@/components/manage-page";
import { requireAdmin } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Manage blog | PunjabSkillUp",
  robots: { index: false, follow: false },
};

export default async function ManageBlogPage() {
  await connection();
  const { supabase } = await requireAdmin();
  const { data: posts, error } = await supabase.from("blog_posts")
    .select("id,title,slug,category,status,updated_at,published_at")
    .order("updated_at", { ascending: false });

  return (
    <ManagePage>
      <header className="manage-heading">
        <span className="manage-eyebrow">CONTENT</span>
        <h1>Blog</h1>
        <p>Write, review, and publish useful learning guides.</p>
        <Link className="manage-primary-link" href="/manage/blog/new">Create article</Link>
      </header>
      {error ? (
        <p className="manage-message" role="alert">Blog articles are unavailable. Apply the blog migration and try again.</p>
      ) : posts?.length ? (
        <div className="manage-table-wrap">
          <table className="manage-table">
            <thead><tr><th scope="col">Article</th><th scope="col">Category</th><th scope="col">Status</th><th scope="col">Updated</th><th scope="col"><span className="visually-hidden">Edit</span></th></tr></thead>
            <tbody>{posts.map((post) => (
              <tr key={post.id}>
                <th scope="row">{post.title}<small className="manage-table-subtext">blogs.punjabskillup.in/{post.slug}</small></th>
                <td>{post.category || "—"}</td>
                <td><span className={`manage-status${post.status === "published" ? " is-published" : ""}`}>{post.status}</span></td>
                <td>{new Date(post.updated_at).toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}</td>
                <td><Link className="manage-table-link" href={`/manage/blog/${post.id}`}>Edit</Link></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : (
        <div className="manage-empty"><h2>No articles yet</h2><p>Create a draft, add useful original content, then publish it when it is ready.</p></div>
      )}
    </ManagePage>
  );
}
