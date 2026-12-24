import Image from "next/image";
import { CircleHelp, FileText, Sparkles } from "lucide-react";
import { LiveLessonComments } from "@/components/live-lesson-comments";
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
  is_published: boolean;
};

type HeroProps = {
  featuredCourse: {
    course: PublishedCourseCatalogEntry;
    outline: HeroCourseOutlineRow[];
    instructorName: string | null;
  } | null;
};

const formatDuration = (seconds: number | null) => {
  if (!seconds) return "A short lesson";
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min`;
};

export function Hero({ featuredCourse }: HeroProps) {
  const lessons = featuredCourse?.outline.filter(
    (lesson) => lesson.is_published && lesson.lesson_id && lesson.lesson_title,
  ) ?? [];
  const lesson = lessons.find((item) => item.is_free_preview && item.lesson_type === "video")
    ?? lessons.find((item) => item.lesson_type === "video")
    ?? lessons[0];

  return (
    <section className="hero-section" aria-labelledby="home-hero-title">
      <div className="hero-container">
        <div className="hero-desktop-intro">
          <span className="hero-eyebrow">PUNJABSKILLUP</span>
          <h1 id="home-hero-title">Learn skills that matter.</h1>
          <p>Practical video courses from experienced instructors, at your own pace.</p>
        </div>

        <div className="hero-lecture-stage">
          <div className="hero-orbit-bubbles" aria-hidden="true">
            <span className="hero-orbit-track hero-orbit-track-inner">
              <i className="hero-orbit-dot hero-orbit-dot-small" />
            </span>
            <span className="hero-orbit-track hero-orbit-track-inner hero-orbit-track-inner-offset">
              <i className="hero-orbit-dot hero-orbit-dot-medium" />
            </span>
            <span className="hero-orbit-track hero-orbit-track-inner hero-orbit-track-inner-quarter">
              <i className="hero-orbit-dot hero-orbit-dot-small hero-orbit-dot-plum" />
            </span>
            <span className="hero-orbit-track hero-orbit-track-outer">
              <i className="hero-orbit-dot hero-orbit-dot-large" />
            </span>
            <span className="hero-orbit-track hero-orbit-track-outer hero-orbit-track-outer-offset">
              <i className="hero-orbit-dot hero-orbit-dot-medium hero-orbit-dot-rose" />
            </span>
          </div>
          <div className="hero-lecture-shell">
            <div className="hero-lecture-topbar">
              <span className="hero-lecture-brand">
                <span className="hero-brand-mark">
                  <Image src="/punjabskillup_logo.png" alt="PunjabSkillUp" width={128} height={128} />
                </span>
                YOUR LEARNING SPACE
              </span>
              <span className="hero-lecture-label">PICK UP WHERE YOU LEFT OFF</span>
            </div>
            <div className="hero-lecture-player">
              <div className="hero-player-copy">
                <span className="hero-player-kicker">LECTURE PREVIEW</span>
                <span className="hero-player-skeleton hero-skeleton-long" />
                <span className="hero-player-skeleton hero-skeleton-mid" />
                <span className="hero-player-skeleton hero-skeleton-short" />
                <span className="hero-player-progress"><i /></span>
              </div>
              <Image
                className="hero-teacher-image"
                src="/teaching.webp"
                alt=""
                width={1225}
                height={1284}
                priority
              />
              <LiveLessonComments />
            </div>
            <div className="hero-current-lesson">
              <div>
                <span className="hero-current-course">{featuredCourse?.course.title ?? "A practical course"}</span>
                <h2>{lesson?.lesson_title ?? "Your next lesson starts here"}</h2>
                <p>{featuredCourse?.instructorName ?? "Learn at your own pace"}<span />{formatDuration(lesson?.duration_seconds ?? null)}</p>
              </div>
              <span className="hero-lesson-status">LESSON</span>
            </div>
            <div className="hero-lecture-tools" aria-label="Study tools preview">
              <span><CircleHelp aria-hidden="true" /> Ask</span>
              <span><Sparkles aria-hidden="true" /> Summarise</span>
              <span><FileText aria-hidden="true" /> Notes</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
