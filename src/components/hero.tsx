import Image from "next/image";
import Link from "next/link";
import {
  Award,
  BookOpen,
  CircleHelp,
  Compass,
  FileText,
  Maximize2,
  Pause,
  Play,
  PlayCircle,
  Sparkles,
} from "lucide-react";

type HeroProps = {
  socialLinks: { instagram: string; youtube: string; linkedin: string };
};

export function Hero({ socialLinks }: HeroProps) {
  return (
    <section className="hero-section" aria-labelledby="home-hero-title">
      <div className="hero-container">
        <div className="hero-desktop-intro">
          <h1 id="home-hero-title">
            <span>Learn Industry Skills,</span>
            <span><span>Build</span> <span className="hero-title-accent">Real Projects</span></span>
          </h1>
          <p>Practical courses, guided by experts, for students who want to build, not just learn.</p>
          <div className="hero-cta-stack">
            <Link className="hero-cta-primary" href="/auth?mode=signup">Join free</Link>
            <Link className="hero-cta-secondary" href="/explore">Explore courses</Link>
          </div>
        </div>

        <LmsPreview />
        <nav className="hero-social-links" aria-label="PunjabSkillUp social media">
          <a aria-label="Instagram" href={socialLinks.instagram} rel="noreferrer" target="_blank"><SocialGlyph platform="instagram" /></a>
          <a aria-label="YouTube" href={socialLinks.youtube} rel="noreferrer" target="_blank"><SocialGlyph platform="youtube" /></a>
          <a aria-label="LinkedIn" href={socialLinks.linkedin} rel="noreferrer" target="_blank"><SocialGlyph platform="linkedin" /></a>
        </nav>
      </div>
    </section>
  );
}

export function LmsPreview() {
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
          <div className="hero-lecture-topbar" aria-hidden="true">
            <span className="hero-tablet-brand">Punjab<span>Skill</span>Up</span>
          </div>
          <div className="hero-lecture-layout">
            <aside className="hero-course-sidebar" aria-label="Course preview sections">
              <div className="hero-course-sidebar-heading">
                <span>LEARNING MENU</span>
                <strong>Your learning path</strong>
              </div>
              <div className="hero-course-nav-item is-current">
                <BookOpen aria-hidden="true" />
                <span>My learning</span>
              </div>
              <div className="hero-course-nav-item">
                <Compass aria-hidden="true" />
                <span>Explore courses</span>
              </div>
              <div className="hero-course-nav-item">
                <FileText aria-hidden="true" />
                <span>Notes</span>
              </div>
              <div className="hero-course-nav-item">
                <Award aria-hidden="true" />
                <span>Certificates</span>
              </div>
              <div className="hero-course-nav-item">
                <PlayCircle aria-hidden="true" />
                <span>Free lectures</span>
              </div>
            </aside>
            <div className="hero-lecture-content">
              <div className="hero-lecture-player">
                <span className="hero-player-kicker">LESSON PREVIEW</span>
                <Image
                  className="hero-teacher-image"
                  src="/teaching.webp"
                  alt=""
                  width={1225}
                  height={1284}
                  preload
                />
                <span className="hero-player-center-control" aria-hidden="true">
                  <Pause fill="currentColor" />
                </span>
                <div className="hero-player-controls" aria-hidden="true">
                  <span className="hero-player-timeline"><i /></span>
                  <span className="hero-player-control-row">
                    <Play className="hero-player-small-play" fill="currentColor" />
                    <Maximize2 className="hero-player-fullscreen" />
                  </span>
                </div>
              </div>
              <div className="hero-preview-tools" aria-hidden="true">
                <span><Sparkles />AI help</span>
                <span><CircleHelp />Ask</span>
                <span><FileText />Notes</span>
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
