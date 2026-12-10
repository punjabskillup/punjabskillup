import {
  BrainCircuit,
  Check,
  Gift,
  MonitorSmartphone,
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

export function HomeSocialSection({
  links = {},
}: {
  links?: { instagram?: string; youtube?: string; linkedin?: string };
}) {
  const profiles = [
    { name: "Instagram", platform: "instagram", href: links.instagram },
    { name: "YouTube", platform: "youtube", href: links.youtube },
    { name: "LinkedIn", platform: "linkedin", href: links.linkedin },
  ];

  return (
    <section className="home-social-section" aria-label="Social media">
      <div className="home-content home-social-inner">
        <h2>Follow us</h2>
        <div className="home-social-links">
          {profiles.map(({ name, platform, href }) =>
            href ? (
              <a
                aria-label={name}
                className="home-social-link"
                href={href}
                key={name}
                rel="noreferrer"
                target="_blank"
              >
                <SocialGlyph platform={platform} />
              </a>
            ) : (
              <span aria-label={`${name} profile link not set`} className="home-social-link" key={name}>
                <SocialGlyph platform={platform} />
              </span>
            ),
          )}
        </div>
      </div>
    </section>
  );
}

function SocialGlyph({ platform }: { platform: string }) {
  if (platform === "instagram") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.5" cy="6.5" r="0.8" fill="currentColor" stroke="none" />
      </svg>
    );
  }
  if (platform === "youtube") {
    return (
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path fill="currentColor" d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8Z" />
        <path fill="#fff" d="m9.6 15.5 6.2-3.5-6.2-3.5v7Z" />
      </svg>
    );
  }
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      <path d="M20.45 2H3.55C2.69 2 2 2.68 2 3.52v16.96c0 .84.69 1.52 1.55 1.52h16.9c.86 0 1.55-.68 1.55-1.52V3.52c0-.84-.69-1.52-1.55-1.52ZM8.1 18.65H5.15V9.1H8.1v9.55ZM6.63 7.8a1.71 1.71 0 1 1 0-3.42 1.71 1.71 0 0 1 0 3.42Zm12.02 10.85H15.7V14c0-1.11-.02-2.54-1.55-2.54-1.55 0-1.79 1.21-1.79 2.46v4.73H9.41V9.1h2.83v1.3h.04c.39-.74 1.36-1.52 2.8-1.52 2.99 0 3.57 1.97 3.57 4.53v5.24Z" />
    </svg>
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
      <div className="home-content">
        <Reveal>
          <div className="home-courses-heading-row">
            <h2 className="popular-courses-heading" id="popular-courses-heading">
              Explore courses
            </h2>
            <Link className="home-courses-more" href="/explore">
              Browse all courses
            </Link>
          </div>
        </Reveal>
        <Reveal>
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
