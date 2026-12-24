import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, CircleHelp, Clock3, FileText, Play, Sparkles, Video } from "lucide-react";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";

export type HeroCourseOutlineRow = {
  chapter_id: string;
  chapter_title: string;
  chapter_position: number;
  lesson_id: string | null;
  lesson_title: string | null;
  lesson_type: string | null;
  lesson_position: number | null;
  duration_seconds: number | null;
  is_free_preview: boolean;
};

type HeroCoursePreview = {
  course: PublishedCourseCatalogEntry;
  outline: HeroCourseOutlineRow[];
  instructorName: string | null;
};

function formatDuration(seconds: number | null) {
  if (!seconds) return null;
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min`;
}

export function Hero({
  featuredCourse,
}: {
  featuredCourse: HeroCoursePreview | null;
}) {
  const lessons = featuredCourse?.outline.filter((row) => row.lesson_id && row.lesson_title) ?? [];
  const selectedLesson =
    lessons.find((lesson) => lesson.lesson_type === "video" && lesson.is_free_preview) ??
    lessons.find((lesson) => lesson.lesson_type === "video") ??
    lessons[0] ??
    null;
  const chapterCount = new Set(featuredCourse?.outline.map((row) => row.chapter_id) ?? []).size;
  const selectedLessonIsVideo = selectedLesson?.lesson_type === "video";
  const selectedLessonKind = selectedLesson?.lesson_type === "text"
    ? "LESSON READING"
    : selectedLesson?.lesson_type === "quiz"
      ? "LESSON QUIZ"
      : selectedLesson?.lesson_type === "assignment"
        ? "LESSON ASSIGNMENT"
        : selectedLessonIsVideo
          ? "VIDEO LESSON"
          : "LESSON CONTENT";
  const selectedChapterLessons = selectedLesson
    ? lessons.filter((lesson) => lesson.chapter_id === selectedLesson.chapter_id).slice(0, 4)
    : [];

  return (
    <section className="hero-section" aria-labelledby="home-hero-heading">
      <div className="hero-container">
        <div className="hero-desktop-intro">
          <span className="hero-eyebrow"><span /> PRACTICAL LEARNING, MADE CLEAR</span>
          <h1 id="home-hero-heading">Build skills you can <em>use.</em></h1>
          <p>Follow the lesson, keep the course outline close, and use study tools when you need to review.</p>
          <div className="hero-learning-flow" aria-label="How learning works">
            <span><i>01</i> Watch the lesson</span>
            <span><i>02</i> Follow the outline</span>
            <span><i>03</i> Review and practise</span>
          </div>
        </div>

        {featuredCourse ? (
          <div className="hero-lecture-stage">
            <div className="hero-lecture-shell">
              <header className="hero-lecture-topbar">
                <div className="hero-lecture-brand">
                  <Image src="/punjabskillup_logo.png" alt="PunjabSkillUp" width={34} height={34} />
                  <span>PunjabSkillUp</span>
                </div>
                <div className="hero-lecture-crumb"><span>COURSE</span><b>{featuredCourse.course.title}</b></div>
                <span className="hero-lecture-live-dot" aria-hidden="true" />
              </header>

              <div className="hero-lecture-layout">
                <main className="hero-lecture-main">
                  <div className={`hero-lecture-player${selectedLessonIsVideo ? " is-video" : " is-reading"}`} role="img" aria-label={`${selectedLessonKind.toLowerCase()} preview skeleton`}>
                    <div className="hero-player-skeleton-top"><span /><span /><span /></div>
                    <div className="hero-player-skeleton-center">
                      {selectedLessonIsVideo ? (
                        <>
                          <span className="hero-player-play"><Play aria-hidden="true" fill="currentColor" /></span>
                          <span className="hero-player-bars"><i /><i /><i /><i /></span>
                        </>
                      ) : (
                        <span className="hero-player-reading-lines"><i /><i /><i /><i /></span>
                      )}
                    </div>
                    {selectedLessonIsVideo && <div className="hero-player-skeleton-controls"><span className="hero-player-track"><i /></span><span /><span /><span /></div>}
                    <span className="hero-player-label">{selectedLessonIsVideo ? <Video aria-hidden="true" /> : <FileText aria-hidden="true" />} {selectedLessonKind}</span>
                  </div>

                  <div className="hero-current-lesson">
                    <div className="hero-current-lesson-copy">
                      <span className="hero-current-course">{featuredCourse.course.title}</span>
                      <h2>{selectedLesson?.lesson_title ?? "Course outline is being prepared"}</h2>
                      <div className="hero-current-lesson-meta">
                        {featuredCourse.instructorName && <span>{featuredCourse.instructorName}</span>}
                        {selectedLesson && formatDuration(selectedLesson.duration_seconds) && <span><Clock3 aria-hidden="true" />{formatDuration(selectedLesson.duration_seconds)}</span>}
                        {selectedLesson?.is_free_preview && <span className="hero-preview-access"><Check aria-hidden="true" />Free preview</span>}
                      </div>
                    </div>
                    <Link href={`/courses/${featuredCourse.course.slug}`} className="hero-lecture-course-link" aria-label={`View ${featuredCourse.course.title} course details`}>
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </div>
                </main>

                <aside className="hero-lecture-sidebar" aria-label="Course outline and study tools">
                  <section className="hero-lecture-outline">
                    <header>
                      <div><span>YOUR COURSE</span><h3>Course outline</h3></div>
                      <BookOpen aria-hidden="true" />
                    </header>
                    <div className="hero-outline-count"><b>{chapterCount}</b> {chapterCount === 1 ? "chapter" : "chapters"}<span>·</span><b>{lessons.length}</b> {lessons.length === 1 ? "lesson" : "lessons"}</div>
                    {selectedLesson && selectedChapterLessons.length ? (
                      <div className="hero-outline-chapter">
                        <h4><span>{String(selectedLesson.chapter_position).padStart(2, "0")}</span>{selectedLesson.chapter_title}</h4>
                        <ol>
                          {selectedChapterLessons.map((lesson, index) => {
                            const TypeIcon = lesson.lesson_type === "video" ? Play : lesson.lesson_type === "quiz" ? CircleHelp : FileText;
                            return (
                              <li className={lesson.lesson_id === selectedLesson.lesson_id ? "is-current" : ""} key={lesson.lesson_id}>
                                <span className="hero-outline-index">{String(lesson.lesson_position ?? index + 1).padStart(2, "0")}</span>
                                <span className="hero-outline-lesson-title">{lesson.lesson_title}</span>
                                {lesson.is_free_preview && <span className="hero-outline-free">PREVIEW</span>}
                                <TypeIcon aria-hidden="true" />
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    ) : (
                      <p className="hero-outline-empty">The published course outline will appear here.</p>
                    )}
                  </section>

                  <section className="hero-lecture-tools" aria-labelledby="hero-tools-heading">
                    <span className="hero-tools-icon"><Sparkles aria-hidden="true" /></span>
                    <div><span>BUILT INTO THE LESSON</span><h3 id="hero-tools-heading">Study tools</h3></div>
                    <ul><li>Summaries</li><li>Lesson questions</li><li>Quizzes</li></ul>
                  </section>
                </aside>
              </div>
            </div>

            <div className="hero-floating-note hero-floating-note-lesson"><span>{selectedLesson ? "SELECTED LESSON" : "COURSE PREVIEW"}</span><b>{selectedLesson?.lesson_title ?? featuredCourse.course.title}</b></div>
            <div className="hero-floating-note hero-floating-note-outline"><BookOpen aria-hidden="true" /><b>{chapterCount} chapters · {lessons.length} lessons</b></div>
            <div className="hero-floating-note hero-floating-note-tools"><Sparkles aria-hidden="true" /><b>Summaries · Questions · Quizzes</b></div>
          </div>
        ) : (
          <div className="hero-lecture-stage hero-lecture-stage-empty">
            <div className="hero-lecture-shell hero-lecture-empty-shell">
              <div className="hero-empty-player" aria-hidden="true"><span><Play fill="currentColor" /></span><i /><i /><i /></div>
              <div className="hero-empty-copy"><BookOpen aria-hidden="true" /><p>No published course is available to preview yet.</p><Link href="/explore">Open course catalog <ArrowRight aria-hidden="true" /></Link></div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
