import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  CircleHelp,
  ClipboardList,
  FileText,
  LockKeyhole,
  Play,
} from "lucide-react";
import { AiStudyPanel } from "@/components/ai-study-panel";
import { LearningNavigation } from "@/components/learning-navigation";
import { LectureCommunity } from "@/components/lecture-community";
import { VideoPlayer } from "@/components/video-player";
import { isAuthSessionMissingError } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Lesson | PunjabSkillUp",
  robots: { index: false, follow: false },
};

type OutlineLesson = {
  chapter_id: string;
  chapter_title: string;
  chapter_position: number;
  lesson_id: string | null;
  lesson_title: string | null;
  lesson_type: string | null;
  lesson_position: number | null;
  duration_seconds: number | null;
  is_free_preview: boolean;
  is_published: boolean;
};

export default async function LecturePage({
  params,
}: {
  params: Promise<{ id: string; lectureId: string }>;
}) {
  return (
    <main className="learning-page">
      <Suspense
        fallback={
          <>
            <LearningNavigation name="Learner" />
            <section className="lecture-page-content" aria-live="polite">
              <p>Loading lesson...</p>
            </section>
          </>
        }
      >
        <LectureContent params={params} />
      </Suspense>
    </main>
  );
}

async function LectureContent({
  params,
}: {
  params: Promise<{ id: string; lectureId: string }>;
}) {
  await connection();
  const { id: identifier, lectureId } = await params;
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && !isAuthSessionMissingError(authError)) {
    return (
      <>
        <LearningNavigation name="Learner" />
        <section className="lecture-page-content" role="alert">
          We couldn&apos;t verify your sign-in. Please refresh the page.
        </section>
      </>
    );
  }
  if (!user) {
    const next = `/courses/${identifier}/lectures/${lectureId}`;
    redirect(`/auth?mode=login&next=${encodeURIComponent(next)}`);
  }

  const { data: courseRows, error: courseError } = await supabase.rpc(
    "get_published_course_detail",
    { p_identifier: identifier },
  );
  if (courseError) {
    console.error("Could not load lesson course details.", courseError.message);
    return <LessonError />;
  }
  const course = courseRows?.[0];
  if (!course) notFound();

  const [
    { data: outlineRows, error: outlineError },
    { data: instructors, error: instructorsError },
    { data: enrollment, error: enrollmentError },
    { data: profile, error: profileError },
  ] = await Promise.all([
    supabase.rpc("get_published_course_outline", { p_course_id: course.id }),
    supabase.rpc("get_published_course_instructors", { p_course_id: course.id }),
    supabase
      .from("enrollments")
      .select("course_id")
      .eq("user_id", user.id)
      .eq("course_id", course.id)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle(),
  ]);
  if (outlineError || instructorsError || enrollmentError || profileError) {
    console.error(
      "Could not load lesson access data.",
      outlineError?.message,
      instructorsError?.message,
      enrollmentError?.message,
      profileError?.message,
    );
    return <LessonError />;
  }

  const outline = (outlineRows ?? []) as OutlineLesson[];
  const currentLesson = outline.find((lesson) => lesson.lesson_id === lectureId);
  if (!currentLesson) notFound();

  const isEnrolled = Boolean(enrollment);
  const hasPreviewAccess = currentLesson.is_free_preview;
  let content: {
    id: string;
    title: string;
    description: string;
    lesson_type: string;
    video_provider: string | null;
    video_ref: string | null;
    text_content: string | null;
    material_url: string | null;
    duration_seconds: number | null;
    lesson_position: number;
  } | null = null;
  let contentError: string | null = null;

  if (isEnrolled || hasPreviewAccess) {
    const { data: contentRows, error } = await supabase.rpc(
      "get_course_lesson_content",
      { p_lecture_id: lectureId },
    );
    if (error?.code === "42501") {
      contentError = "Enrollment or preview access is required to view this lesson.";
    } else if (error) {
      console.error("Could not load authorized lesson content.", error.message);
      return <LessonError />;
    } else {
      content = contentRows?.[0] ?? null;
    }
  }

  const metadataName = user.user_metadata.full_name ?? user.user_metadata.name;
  const profileName =
    typeof profile?.full_name === "string" ? profile.full_name.trim() : "";
  const learnerName =
    profileName ||
    (typeof metadataName === "string" ? metadataName.trim() : "") ||
    user.email ||
    "Learner";
  const instructorName = instructors?.[0]?.full_name ?? "Course instructor";
  const rowsByChapter = new Map<string, OutlineLesson[]>();
  for (const lesson of outline) {
    const chapterRows = rowsByChapter.get(lesson.chapter_id) ?? [];
    chapterRows.push(lesson);
    rowsByChapter.set(lesson.chapter_id, chapterRows);
  }
  const canPlay = Boolean(content && !contentError);
  const locked = !isEnrolled && !hasPreviewAccess;

  return (
    <>
      <LearningNavigation name={learnerName} />
      <section className="lecture-page-content">
        <div className="lecture-breadcrumbs">
          <Link href="/dashboard">Dashboard</Link>
          <span aria-hidden="true">/</span>
          <Link href={`/courses/${course.id}`}>{course.title}</Link>
          <span aria-hidden="true">/</span>
          <span>{currentLesson.lesson_title}</span>
        </div>
        <div className="lecture-workspace">
          <div className="lecture-main">
            {locked ? (
              <section className="ai-enrollment-notice" aria-labelledby="lesson-locked-heading">
                <LockKeyhole aria-hidden="true" />
                <h2 id="lesson-locked-heading">Enroll to unlock this lesson</h2>
                <p>Preview lessons are available after sign-in. Enroll to access the full course.</p>
                <Link className="primary-action" href={`/courses/${course.id}`}>
                  View course and enroll
                </Link>
              </section>
            ) : contentError ? (
              <div className="video-unavailable" role="alert">{contentError}</div>
            ) : content && content.lesson_type === "video" ? (
              content.video_provider && content.video_ref ? (
                <VideoPlayer
                  lectureId={content.id}
                  videoProvider={content.video_provider}
                  videoRef={content.video_ref}
                  title={content.title}
                />
              ) : (
                <div className="video-unavailable" role="status">
                  This lesson&apos;s video is unavailable. Please contact the instructor.
                </div>
              )
            ) : content && content.lesson_type === "text" ? (
              <article className="lecture-text-content">
                <div className="lecture-text-label"><FileText aria-hidden="true" /> Lesson reading</div>
                <h2>{content.title}</h2>
                {content.description && <p className="lecture-text-description">{content.description}</p>}
                <div className="lecture-text-body">{content.text_content}</div>
              </article>
            ) : content && content.lesson_type === "material" ? (
              <section className="lecture-material-content">
                <FileText aria-hidden="true" />
                <h2>{content.title}</h2>
                {content.description && <p>{content.description}</p>}
                {content.material_url ? (
                  <a className="primary-action" href={content.material_url} target="_blank" rel="noreferrer">
                    Open course material
                  </a>
                ) : (
                  <p>This course material is not available yet.</p>
                )}
              </section>
            ) : content ? (
              <section className="lecture-placeholder-content">
                {content.lesson_type === "quiz" ? (
                  <CircleHelp aria-hidden="true" />
                ) : (
                  <ClipboardList aria-hidden="true" />
                )}
                <h2>{content.title}</h2>
                {content.description && <p>{content.description}</p>}
                <p>
                  {content.lesson_type === "quiz"
                    ? "The quiz builder will be available in Phase 6."
                    : "Assignments will be available in Phase 7."}
                </p>
              </section>
            ) : (
              <div className="video-unavailable" role="status">
                This lesson is not available.
              </div>
            )}

            <div className="lecture-heading">
              <span className="eyebrow">{course.title}</span>
              <h1 className="lecture-page-title">{currentLesson.lesson_title}</h1>
              <p>Instructor: {instructorName}</p>
              {canPlay && content?.description && (
                <p className="lecture-author-description">{content.description}</p>
              )}
            </div>
            <div className="lecture-footer">
              <Link href={`/courses/${course.id}`}><ArrowLeft aria-hidden="true" /> View course content</Link>
              {currentLesson.lesson_position && <span>Lesson {currentLesson.lesson_position}</span>}
            </div>
            <LectureCommunity lectureId={lectureId} canInteract={canPlay} />
          </div>

          <aside className="lecture-ai-column" id="ai-tools">
            {isEnrolled ? (
              <Suspense fallback={<p className="ai-panel-loading">Loading study tools...</p>}>
                <AiStudyPanel lectureId={lectureId} />
              </Suspense>
            ) : (
              <section className="ai-enrollment-notice">
                <h2>Unlock your AI study partner</h2>
                <p>Enroll in this course to get summaries, lecture Q&amp;A, and quizzes.</p>
                <Link className="primary-action" href={`/courses/${course.id}`}>
                  View course
                </Link>
              </section>
            )}
            <details className="lecture-list-section lecture-list-collapsible" open>
              <summary>
                <span>
                  <span className="eyebrow">COURSE CONTENT</span>
                  <strong>Lessons</strong>
                </span>
                <span className="course-count">{outline.length} lessons</span>
              </summary>
              {outline.length ? (
                <div className="lecture-course-outline">
                  {[...rowsByChapter.entries()].map(([chapterId, chapterRows]) => (
                    <section key={chapterId}>
                      <h3>{chapterRows[0].chapter_title}</h3>
                      <ol className="lecture-list">
                        {chapterRows.filter((item) => item.lesson_id).map((item) => {
                          const previewAvailable = item.is_free_preview;
                          const itemUnlocked = isEnrolled || previewAvailable;
                          const itemHref = itemUnlocked
                            ? `/courses/${course.id}/lectures/${item.lesson_id}`
                            : `/courses/${course.id}`;
                          const TypeIcon =
                            item.lesson_type === "video"
                              ? Play
                              : item.lesson_type === "quiz"
                                ? CircleHelp
                                : item.lesson_type === "assignment"
                                  ? ClipboardList
                                  : FileText;
                          return (
                            <li key={item.lesson_id}>
                              <Link
                                className={`lecture-list-link${item.lesson_id === lectureId ? " is-current" : ""}${itemUnlocked ? "" : " is-locked"}`}
                                href={itemHref}
                                aria-current={item.lesson_id === lectureId ? "page" : undefined}
                              >
                                {itemUnlocked ? (
                                  <TypeIcon className="lucide-icon" aria-hidden="true" />
                                ) : (
                                  <LockKeyhole className="lucide-icon" aria-hidden="true" />
                                )}
                                <span className="lecture-title">{item.lesson_title}</span>
                                {previewAvailable && !isEnrolled && <span className="course-public-preview-badge">Preview</span>}
                              </Link>
                            </li>
                          );
                        })}
                      </ol>
                    </section>
                  ))}
                </div>
              ) : (
                <p className="lecture-list-empty">No lessons are available yet.</p>
              )}
            </details>
          </aside>
        </div>
      </section>
    </>
  );
}

function LessonError() {
  return (
    <>
      <LearningNavigation name="Learner" />
      <div className="database-notice lecture-page-content" role="alert">
        <strong>We couldn&apos;t load this lesson.</strong>
        <p>Check that the course migrations have been applied and try again.</p>
      </div>
    </>
  );
}
