import { ArrowUpRight, BookOpen, Check, Play, Sparkles } from "lucide-react";
import Image from "next/image";
import HeroCarousel from "@/components/HeroCarousel";

export function Hero({ showDashboard = false }: { showDashboard?: boolean }) {
  return (
    <section className="hero-section" aria-label="Learn with PunjabSkillUp">
      <div className="hero-container">
        <HeroCarousel showDashboard={showDashboard} />
        <div className="hero-preview" aria-label="Preview of the PunjabSkillUp learning experience">
          <div className="hero-preview-glow" />
          <div className="hero-preview-card">
            <div className="hero-preview-topline">
              <span className="hero-preview-brand-mark">
                <Image
                  src="/punjabskillup_logo.png"
                  alt=""
                  width={35}
                  height={35}
                />
              </span>
              <div><strong>YOUR LEARNING SPACE</strong><small>Pick up where you left off</small></div>
              <span className="hero-preview-menu" aria-hidden="true">•••</span>
            </div>
            <div className="hero-preview-cover">
              <span className="hero-preview-cover-label"><BookOpen aria-hidden="true" /> COURSE PREVIEW</span>
              <span className="hero-preview-play"><Play aria-hidden="true" fill="currentColor" /></span>
              <span className="hero-preview-cover-caption">Learn one lesson at a time</span>
            </div>
            <div className="hero-preview-course-copy">
              <div className="hero-preview-course-title"><span>YOUR COURSE</span><strong>Build skills with clear, practical lessons</strong></div>
              <span className="hero-preview-progress-label">IN PROGRESS <b>2 OF 6</b></span>
            </div>
            <div className="hero-preview-progress"><span /></div>
            <div className="hero-preview-lesson-row">
              <span><Check aria-hidden="true" /></span><div><b>Start with the fundamentals</b><small>Video lesson · 8 min</small></div><ArrowUpRight aria-hidden="true" />
            </div>
          </div>
          <div className="hero-preview-helper"><span><Sparkles aria-hidden="true" /></span><div><b>Need a clearer explanation?</b><small>Ask the lesson study helper</small></div><ArrowUpRight aria-hidden="true" /></div>
        </div>
      </div>
    </section>
  );
}
