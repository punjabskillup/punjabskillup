import {
  BrainCircuit,
  Check,
  Gift,
  MonitorSmartphone,
  Video,
} from "lucide-react";
import Link from "next/link";
import Reveal from "@/components/Reveal";
import { CatalogCourseCard } from "@/components/catalog-course-card";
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
    <section className="home-section benefits-section" aria-label="Learning benefits">
      <div className="home-content">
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
    priceLabel: string;
  }[];
}) {
  return (
    <section className="home-section courses-section" aria-labelledby="popular-courses-heading">
      <div className="home-content">
        <Reveal>
          <h2 className="popular-courses-heading" id="popular-courses-heading">
            Explore courses
          </h2>
        </Reveal>
        <Reveal>
          {courses.length ? (
            <div className="catalog-course-grid home-course-grid">
              {courses.map(({ course, thumbnailUrl, priceLabel }) => (
                <CatalogCourseCard
                  key={course.id}
                  course={course}
                  thumbnailUrl={thumbnailUrl}
                  priceLabel={priceLabel}
                />
              ))}
            </div>
          ) : (
            <div className="home-courses-empty">
              <p>New courses are on the way. Visit the catalog for the latest updates.</p>
            </div>
          )}
          <div className="home-courses-more">
            <Link className="popular-sign-in-button" href="/explore">
              Browse all courses
            </Link>
          </div>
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
          <h2 id="study-heading">Stuck on a topic? Ask the lecture.</h2>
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
            <strong>Lecture helper</strong>
            <span>Example</span>
          </div>
          <p className="study-message study-message-user">Summarise this lecture</p>
          <p className="study-message study-message-answer">
            Here are the key points from this lesson…
          </p>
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
          <h2>Share your skills. Teach on PunjabSkillUp.</h2>
          <p>Upload your lectures and reach learners across Punjab.</p>
        </div>
        <Link className="teach-button" href="/teach">
          Become an instructor
        </Link>
      </Reveal>
    </section>
  );
}
