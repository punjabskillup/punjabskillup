import Image from "next/image";
import {
  BookOpen,
  CircleHelp,
  FileText,
  LayoutDashboard,
  ListVideo,
  Sparkles,
} from "lucide-react";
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
  socialLinks: { instagram: string; youtube: string; linkedin: string };
};

const formatDuration = (seconds: number | null) => {
  if (!seconds) return "A short lesson";
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min`;
};

export function Hero({ featuredCourse, socialLinks }: HeroProps) {
  return (
    <section className="hero-section" aria-labelledby="home-hero-title">
      <div className="hero-container">
        <div className="hero-desktop-intro">
          <span className="hero-eyebrow">PUNJABSKILLUP</span>
          <h1 id="home-hero-title">Learn skills that matter.</h1>
          <p>Practical video courses from experienced instructors, at your own pace.</p>
        </div>

        <LmsPreview featuredCourse={featuredCourse} />
        <nav className="hero-social-links" aria-label="PunjabSkillUp social media">
          <a aria-label="Instagram" href={socialLinks.instagram} rel="noreferrer" target="_blank"><SocialGlyph platform="instagram" /></a>
          <a aria-label="YouTube" href={socialLinks.youtube} rel="noreferrer" target="_blank"><SocialGlyph platform="youtube" /></a>
          <a aria-label="LinkedIn" href={socialLinks.linkedin} rel="noreferrer" target="_blank"><SocialGlyph platform="linkedin" /></a>
        </nav>
      </div>
    </section>
  );
}

export function LmsPreview({
  featuredCourse,
}: {
  featuredCourse: HeroProps["featuredCourse"];
}) {
  const lessons = featuredCourse?.outline.filter(
    (lesson) => lesson.is_published && lesson.lesson_id && lesson.lesson_title,
  ) ?? [];
  const lesson = lessons.find((item) => item.is_free_preview && item.lesson_type === "video")
    ?? lessons.find((item) => item.lesson_type === "video")
    ?? lessons[0];

  return (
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
      <div className="hero-tablet-device">
        <span className="hero-tablet-camera" aria-hidden="true"><i /></span>
        <div className="hero-lecture-shell">
          <div className="hero-lecture-topbar">
            <span className="hero-lecture-brand">
              <span className="hero-brand-mark">
                <Image src="/punjabskillup_logo.png" alt="PunjabSkillUp" width={128} height={128} />
              </span>
              YOUR LEARNING SPACE
            </span>
            <span className="hero-lecture-label">LEARNING PREVIEW</span>
          </div>
          <div className="hero-lecture-layout">
            <aside className="hero-course-sidebar" aria-label="Course preview sections">
              <div className="hero-course-sidebar-heading">
                <span>COURSE MENU</span>
                <strong>Your learning path</strong>
              </div>
              <div className="hero-course-nav-item">
                <LayoutDashboard aria-hidden="true" />
                <span>Overview</span>
              </div>
              <div className="hero-course-nav-item is-current">
                <ListVideo aria-hidden="true" />
                <span>Lessons</span>
              </div>
              <div className="hero-course-nav-item">
                <BookOpen aria-hidden="true" />
                <span>Study tools</span>
              </div>
            </aside>
            <div className="hero-lecture-content">
              <div className="hero-lecture-player">
                <svg className="hero-player-diagram" viewBox="0 0 220 72" aria-hidden="true">
                  <path d="M4 12.5h212M4 35.5h212M4 58.5h212" />
                  <path className="hero-player-chart-line" d="m8 53 31-12 27 7 31-25 28 12 30-18 27 7 29-15" />
                  <circle cx="39" cy="41" r="2.5" />
                  <circle cx="97" cy="23" r="2.5" />
                  <circle cx="155" cy="17" r="2.5" />
                </svg>
                <div className="hero-player-copy">
                  <span className="hero-player-kicker">LESSON PREVIEW</span>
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
                  preload
                />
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
      </div>
    </div>
  );
}

function SocialGlyph({ platform }: { platform: "instagram" | "youtube" | "linkedin" }) {
  if (platform === "instagram") {
    return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" /></svg>;
  }
  if (platform === "youtube") {
    return <svg aria-hidden="true" viewBox="0 0 24 24"><path fill="currentColor" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8Z" /><path fill="#fff" d="m9.6 15.5 6.2-3.5-6.2-3.5v7Z" /></svg>;
  }
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.58c0-1.33-.03-3.05-1.86-3.05-1.86 0-2.14 1.45-2.14 2.95v5.68H9.33V8.98h3.42v1.57h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.28 2.37 4.28 5.45v6.3ZM5.31 7.42a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.09 20.45H3.53V8.98h3.56v11.47ZM22.22 0H1.77C.79 0 0 .77 0 1.72v20.56C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.72V1.72C24 .77 23.2 0 22.22 0Z" /></svg>;
}
