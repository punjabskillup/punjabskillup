import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { ManagePage } from "@/components/manage-page";
import { createBlogPostAction } from "@/app/manage/blog/actions";
import { requireAdmin } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Create blog article | PunjabSkillUp",
  robots: { index: false, follow: false },
};

export default function NewBlogPostPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  return <Suspense fallback={<ManagePage><p className="manage-muted">Loading article form...</p></ManagePage>}><NewBlogPostContent searchParams={searchParams} /></Suspense>;
}

async function NewBlogPostContent({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  await connection();
  await requireAdmin();
  const params = await searchParams;
  return (
    <ManagePage>
      <header className="manage-heading"><span className="manage-eyebrow">NEW ARTICLE</span><h1>Create an article</h1><p>Start with a clear, specific title. The article will be saved as a draft.</p></header>
      {params.error && <p className="manage-message" role="alert">{params.error === "invalid" ? "Use a title between 8 and 160 characters." : params.error === "unavailable" ? "Please wait a moment before creating another article." : "The draft could not be created. Apply the blog migration and try again."}</p>}
      <form action={createBlogPostAction} className="manage-form blog-create-form">
        <label className="manage-field">Article title<input name="title" type="text" minLength={8} maxLength={160} required autoFocus placeholder="A clear, specific guide title" /></label>
        <p className="manage-field-hint">A unique URL will be generated from the title. You can refine it in the editor.</p>
        <button className="manage-primary-button" type="submit">Create draft</button>
      </form>
    </ManagePage>
  );
}
