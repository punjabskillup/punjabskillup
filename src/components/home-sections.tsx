import {
  BrainCircuit,
  Check,
  Gift,
  MonitorSmartphone,
  ArrowRight,
  Sparkles,
  Video,
} from "lucide-react";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { HomeCourseCarousel } from "@/components/home-course-carousel";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";

const benefits = [
  {
    icon: Video,
    title: "Video lessons",
    description: "Learn step by step from real instructors.",
  },
  {
    icon: MonitorSmartphone,
    title: "Learn anywhere",
    description: "Phone, tablet or laptop. Pick up where you left off.",
  },
  {
    icon: Gift,
    title: "Free to start",
    description: "Join for free and begin learning today.",
  },
  {
    icon: BrainCircuit,
    title: "AI study help",
    description: "Summaries, answers and quizzes in every course.",
  },
] as const;

export function BenefitsSection() {
  return (
    <section className="home-section benefits-section" aria-labelledby="home-benefits-heading">
      <div className="home-content">
        <div className="home-section-heading">
          <span className="home-section-eyebrow">MADE FOR REAL PROGRESS</span>
          <h2 id="home-benefits-heading">Learn with the tools that work for you.</h2>
          <p>Clear lessons and useful tools help you keep moving, one skill at a time.</p>
        </div>
        <div className="benefit-card benefit-card-on-load">
          {benefits.map(({ icon: Icon, title, description }) => (
            <div className="benefit-item" key={title}>
              <Icon className="benefit-icon" aria-hidden="true" strokeWidth={1.8} />
              <div>
                <h2>{title}</h2>
                <p>{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PopularCoursesSection({
  courses,
}: {
  courses: {
    course: PublishedCourseCatalogEntry;
    thumbnailUrl: string | null;
  }[];
}) {
  return (
    <section className="home-section courses-section" aria-labelledby="popular-courses-heading">
      <svg className="home-course-wobble" viewBox="0 0 260 28" aria-hidden="true">
        <path d="M4 17C20 4 35 27 52 15S82 4 99 16s29 12 46-1 29-11 47 1 32 11 64-5" />
        <path d="M68 22c12-8 23-8 36-2m72 1c12-7 23-7 35-1" />
      </svg>
      <div className="home-content">
        <Reveal className="home-courses-reveal" threshold={0.03}>
          <div className="home-courses-heading-row">
            <div>
              <span className="home-section-eyebrow">START WITH A SKILL</span>
              <h2 className="popular-courses-heading" id="popular-courses-heading">
                Find your next step.
              </h2>
              <p>Explore practical courses made to help you learn by doing.</p>
            </div>
            <Link className="home-courses-more" href="/explore">
              Browse all courses <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
        <Reveal className="home-courses-reveal" threshold={0.03}>
          {courses.length ? <HomeCourseCarousel courses={courses} /> : (
            <div className="home-courses-empty">
              <p>New courses are on the way. Visit the catalog for the latest updates.</p>
            </div>
          )}
        </Reveal>
      </div>
    </section>
  );
}

export function StudySmarterSection() {
  return (
    <section className="study-section" aria-labelledby="study-heading">
      <div className="study-inner home-content">
        <Reveal variant="left" className="study-copy">
          <span className="study-eyebrow">STUDY SMARTER</span>
          <h2 id="study-heading">A little help when you need it.</h2>
          <p>
            Every course includes an AI study helper built on your instructor&apos;s own
            lectures.
          </p>
          <ul className="study-benefits">
            <li><Check aria-hidden="true" />Summaries of every lecture</li>
            <li><Check aria-hidden="true" />Answers based on what was taught</li>
            <li><Check aria-hidden="true" />Quizzes to check what you learned</li>
          </ul>
        </Reveal>
        <Reveal variant="right" className="study-example">
          <div className="study-example-heading">
            <span className="study-example-icon"><Sparkles aria-hidden="true" /></span>
            <div><strong>Lecture study helper</strong><span>Based on your lesson</span></div>
            <span className="study-example-status">READY</span>
          </div>
          <p className="study-message study-message-user">Can you explain the main idea simply?</p>
          <p className="study-message study-message-answer">
            Here&apos;s the idea in a few clear steps, with the key points from this lesson…
          </p>
          <div className="study-example-actions"><span>Summarise</span><span>Ask a question</span><span>Try a quiz</span></div>
        </Reveal>
      </div>
    </section>
  );
}

export function TeachBand() {
  return (
    <section className="teach-section home-content">
      <Reveal className="teach-card">
        <div>
          <span className="teach-eyebrow">TEACH ON PUNJABSKILLUP</span>
          <h2>Share your skills. Teach on PunjabSkillUp.</h2>
          <p>Upload your lectures and reach learners across Punjab.</p>
        </div>
        <Link className="teach-button" href="/teach">
          Become an instructor <ArrowRight aria-hidden="true" />
        </Link>
      </Reveal>
    </section>
  );
}
