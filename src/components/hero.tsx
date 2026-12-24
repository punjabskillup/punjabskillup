import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, Check, CircleHelp, Clock3, Play, Sparkles } from "lucide-react";
import { CatalogThumbnail } from "@/components/catalog-thumbnail";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";

export type HeroCourseOutlineRow = {
  chapter_title: string;
  lesson_title: string | null;
  lesson_type: string | null;
  duration_seconds: number | null;
  is_free_preview: boolean;
};

type HeroCoursePreview = {
  course: PublishedCourseCatalogEntry;
  thumbnailUrl: string | null;
  outline: HeroCourseOutlineRow[];
};

export function Hero({
  showDashboard = false,
  featuredCourse,
}: {
  showDashboard?: boolean;
  featuredCourse: HeroCoursePreview | null;
}) {
  const lessons = featuredCourse?.outline.filter((row) => row.lesson_title).slice(0, 3) ?? [];

  return (
    <section className="hero-section" aria-labelledby="home-hero-heading">
      <div className="hero-container">
        <div className="hero-copy">
          <span className="hero-eyebrow"><span /> PRACTICAL LEARNING, MADE CLEAR</span>
          <h1 id="home-hero-heading">Build skills you can <em>use.</em></h1>
          <p>Explore practical courses, learn from focused lessons, and use built-in study support to keep moving.</p>
          <div className="hero-copy-actions">
            <Link className="hero-primary-action" href="/explore">Explore courses <ArrowRight aria-hidden="true" /></Link>
            {showDashboard ? (
              <Link className="hero-secondary-action" href="/dashboard">Go to dashboard</Link>
            ) : (
              <Link className="hero-secondary-action" href="/auth?mode=signup">Join free</Link>
            )}
          </div>
          <div className="hero-copy-note"><Check aria-hidden="true" /><span>Learn at your pace, on your schedule.</span></div>
        </div>

        {featuredCourse ? (
          <aside className="hero-workspace" aria-label={`Preview of ${featuredCourse.course.title}`}>
            <div className="hero-workspace-glow" />
            <div className="hero-workspace-window">
              <div className="hero-workspace-bar">
                <div className="hero-workspace-brand">
                  <span className="hero-workspace-logo"><Image src="/punjabskillup_logo.png" alt="" width={32} height={32} /></span>
                  <span>PunjabSkillUp <small>LEARNING SPACE</small></span>
                </div>
                <span className="hero-workspace-status"><i /> COURSE OVERVIEW</span>
              </div>

              <div className="hero-workspace-course">
                <CatalogThumbnail
                  className="hero-workspace-thumbnail"
                  src={featuredCourse.thumbnailUrl}
                  title={featuredCourse.course.title}
                />
                <div className="hero-workspace-course-copy">
                  <span className="hero-workspace-kicker">FEATURED COURSE</span>
                  <h2>{featuredCourse.course.title}</h2>
                  <p>{featuredCourse.course.description}</p>
                  <div className="hero-workspace-meta">
                    {featuredCourse.course.duration_label && <span><Clock3 aria-hidden="true" />{featuredCourse.course.duration_label}</span>}
                    {featuredCourse.course.medium && <span>{featuredCourse.course.medium}</span>}
                    <span>{featuredCourse.course.price_inr === 0 ? "Free" : `₹${featuredCourse.course.price_inr.toLocaleString("en-IN")}`}</span>
                  </div>
                  <Link href={`/courses/${featuredCourse.course.slug}`}>View course details <ArrowRight aria-hidden="true" /></Link>
                </div>
              </div>

              <div className="hero-workspace-bottom">
                <div className="hero-curriculum">
                  <div className="hero-preview-section-title"><span><BookOpen aria-hidden="true" /> COURSE CONTENT</span><span>{lessons.length ? `${lessons.length} LESSONS SHOWN` : "COURSE OUTLINE"}</span></div>
                  {lessons.length ? (
                    <ol>
                      {lessons.map((lesson, index) => (
                        <li key={`${lesson.chapter_title}-${lesson.lesson_title}-${index}`}>
                          <span className="hero-lesson-index">{String(index + 1).padStart(2, "0")}</span>
                          <span className="hero-lesson-copy"><b>{lesson.lesson_title}</b><small>{lesson.chapter_title}{lesson.is_free_preview ? " · Free preview" : ""}</small></span>
                          <span className="hero-lesson-type">{lesson.lesson_type === "video" ? <Play aria-hidden="true" /> : <BookOpen aria-hidden="true" />}</span>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="hero-outline-empty">Open the course page to see the current lesson outline.</p>
                  )}
                </div>
                <div className="hero-study-helper">
                  <span className="hero-study-helper-icon"><Sparkles aria-hidden="true" /></span>
                  <div><strong>AI study helper</strong><small>Lesson summaries, questions and quizzes</small></div>
                  <span className="hero-study-helper-go" aria-hidden="true"><CircleHelp /></span>
                </div>
              </div>
            </div>
          </aside>
        ) : (
          <aside className="hero-workspace hero-workspace-empty" aria-label="PunjabSkillUp course catalog preview">
            <div className="hero-empty-card">
              <span className="hero-empty-icon"><BookOpen aria-hidden="true" /></span>
              <span className="hero-workspace-kicker">YOUR NEXT LEARNING SPACE</span>
              <h2>Find a course and make your next move.</h2>
              <p>Explore the course catalog to see what is currently available.</p>
              <Link href="/explore">Open course catalog <ArrowRight aria-hidden="true" /></Link>
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
