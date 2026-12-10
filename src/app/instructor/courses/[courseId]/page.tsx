import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { CourseEditor } from "@/components/course-editor";
import { createSignedThumbnailUrls } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Course editor | PunjabSkillUp",
  robots: { index: false, follow: false },
};

export default function CourseEditorPage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  return (
    <main className="learning-page">
      <Suspense
        fallback={
          <section className="course-editor-loading" aria-live="polite">
            <p>Loading course editor...</p>
          </section>
        }
      >
        <CourseEditorContent params={params} />
      </Suspense>
    </main>
  );
}

async function CourseEditorContent({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  await connection();
  const { courseId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/auth?mode=login");

  const [
    { data: isAdmin, error: adminError },
    { data: membership, error: membershipError },
  ] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase
      .from("course_members")
      .select("role")
      .eq("course_id", courseId)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (adminError || membershipError) {
    console.error(
      "Course editor access check failed.",
      adminError?.message,
      membershipError?.message,
    );
    return (
      <section className="course-editor-loading" role="alert">
        We couldn&apos;t verify your course permissions. Please refresh the page.
      </section>
    );
  }

  const role = isAdmin
    ? "admin"
    : membership?.role === "owner" ||
        membership?.role === "instructor" ||
        membership?.role === "assistant"
      ? membership.role
      : null;
  if (!role) redirect("/dashboard");

  const [
    { data: course, error: courseError },
    { data: chapters, error: chaptersError },
    { data: lessons, error: lessonsError },
    { data: members, error: membersError },
  ] = await Promise.all([
    supabase
      .from("courses")
      .select(
        "id,slug,title,description,thumbnail_path,price_inr,is_published,workflow_status,duration_label,medium,batch_start_date",
      )
      .eq("id", courseId)
      .maybeSingle(),
    supabase
      .from("chapters")
      .select("id,course_id,title,description,position")
      .eq("course_id", courseId)
      .order("position", { ascending: true }),
    supabase
      .from("lectures")
      .select(
        "id,course_id,chapter_id,title,description,position,lesson_type,video_provider,video_ref,text_content,material_url,is_free,is_published,duration_seconds",
      )
      .eq("course_id", courseId)
      .order("position", { ascending: true }),
    supabase
      .from("course_members")
      .select("user_id,role")
      .eq("course_id", courseId)
      .order("role", { ascending: true }),
  ]);

  if (courseError || chaptersError || lessonsError || membersError) {
    console.error(
      "Course editor data load failed.",
      courseError?.message,
      chaptersError?.message,
      lessonsError?.message,
      membersError?.message,
    );
    return (
      <section className="course-editor-loading" role="alert">
        Course content is unavailable. Check that the Phase 2 migrations have been applied.
      </section>
    );
  }
  if (!course) notFound();

  const { urls, error: thumbnailError } = await createSignedThumbnailUrls(
    supabase,
    [course.thumbnail_path],
  );
  if (thumbnailError) {
    console.error("Course editor thumbnail preview failed.", thumbnailError);
  }

  return (
    <CourseEditor
      key={`${course.id}:${course.title}:${course.description}:${course.thumbnail_path ?? ""}:${course.duration_label ?? ""}:${course.medium ?? ""}:${course.batch_start_date ?? ""}:${course.price_inr}`}
      course={course}
      chapters={chapters ?? []}
      lessons={lessons ?? []}
      members={members ?? []}
      role={role}
      thumbnailUrl={urls[0] ?? null}
    />
  );
}
