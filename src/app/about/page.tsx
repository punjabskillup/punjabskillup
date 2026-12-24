import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowRight,
  BookOpen,
  BrainCircuit,
  Compass,
  MonitorSmartphone,
  Sparkles,
  Video,
} from "lucide-react";
import { BreadcrumbJsonLd, JsonLd } from "@/components/json-ld";
import { PublicPageShell } from "@/components/public-page-shell";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";
import { absoluteUrl, publicMetadata } from "@/lib/seo";

const title = "About PunjabSkillUp | Online Courses and AI Study Support";
const description =
  "PunjabSkillUp brings practical online courses, instructor-led lessons and AI study support together. Explore available courses and learn at your own pace.";

export const metadata: Metadata = publicMetadata(title, description, "/about");

const learningSteps = [
  {
    icon: Compass,
    number: "01",
    title: "Find your next skill",
    copy: "Explore a course that fits what you want to learn, then see its description and curriculum before you begin.",
  },
  {
    icon: Video,
    number: "02",
    title: "Learn one lesson at a time",
    copy: "Follow instructor-led lessons at a pace that works for you, and return to the parts you want to revisit.",
  },
  {
    icon: BrainCircuit,
    number: "03",
    title: "Review and practise",
    copy: "Use summaries, lesson-based answers and quizzes to reinforce what you have just learned.",
  },
];

export default async function AboutPage() {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_published_course_catalog");
  const courses = error ? [] : ((data ?? []) as PublishedCourseCatalogEntry[]).slice(0, 3);

  if (error) {
    console.error("About page course list failed to load.", error.message);
  }

  return (
    <PublicPageShell>
      <BreadcrumbJsonLd items={[{ name: "Home", path: "/" }, { name: "About PunjabSkillUp", path: "/about" }]} />
      {courses.length > 0 && (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Courses on PunjabSkillUp",
            itemListElement: courses.map((course, index) => ({
              "@type": "ListItem",
              position: index + 1,
              name: course.title,
              url: absoluteUrl(`/courses/${course.slug}`),
            })),
          }}
        />
      )}

      <article className="about-experience">
        <section className="about-hero" aria-labelledby="about-heading">
          <div className="about-hero-copy">
            <nav className="breadcrumbs about-breadcrumbs" aria-label="Breadcrumb">
              <Link href="/">Home</Link><span aria-hidden="true">/</span><span>About</span>
            </nav>
            <span className="about-eyebrow"><span /> LEARN WITH A LITTLE MORE CLARITY</span>
            <h1 id="about-heading">Skills grow when learning feels within reach.</h1>
            <p className="about-hero-lede">
              PunjabSkillUp brings practical online courses, instructor-led lessons and helpful study tools together in one place.
            </p>
            <div className="about-hero-actions">
              <Link className="about-button about-button-primary" href="/explore">
                Explore courses <ArrowRight aria-hidden="true" />
              </Link>
              <a className="about-text-link" href="#how-learning-works">
                See how it works <ArrowDownRight aria-hidden="true" />
              </a>
            </div>
          </div>
          <div className="about-hero-art" aria-label="Learning tools on PunjabSkillUp" role="img">
            <div className="about-art-orbit about-art-orbit-one" />
            <div className="about-art-orbit about-art-orbit-two" />
            <div className="about-art-main-card">
              <div className="about-art-card-top"><span className="about-art-dot" /><span>YOUR LEARNING SPACE</span><span className="about-art-menu">•••</span></div>
              <div className="about-art-book"><BookOpen aria-hidden="true" /></div>
              <span className="about-art-kicker">ONE LESSON AT A TIME</span>
              <strong>Learn it.<br />Understand it.<br /><em>Make it yours.</em></strong>
              <div className="about-art-progress"><span /><span /><span /><span /><span /></div>
              <small>Keep your progress moving</small>
            </div>
            <div className="about-art-helper"><span><Sparkles aria-hidden="true" /></span><div><b>Study helper</b><small>Ready when a topic gets tricky</small></div><ArrowRight aria-hidden="true" /></div>
            <div className="about-art-stamp"><span>PSU</span><small>LEARN<br />FORWARD</small></div>
          </div>
          <div className="about-hero-footnote"><span>Made for curious minds</span><span>Online, at your pace</span><span>Rooted in Punjab</span></div>
        </section>

        <section className="about-course-section" aria-labelledby="about-courses-heading">
          <div className="about-section-heading">
            <div>
              <span className="about-eyebrow">START SOMEWHERE GOOD</span>
              <h2 id="about-courses-heading">Explore what you can learn</h2>
              <p>Browse published courses, get a feel for what is covered, and open the details that matter to you.</p>
            </div>
            <Link className="about-section-link" href="/explore">Browse all courses <ArrowRight aria-hidden="true" /></Link>
          </div>
          {courses.length > 0 ? (
            <div className="about-course-grid">
              {courses.map((course, index) => (
                <Link className={`about-course-card about-course-card-${index + 1}`} href={`/courses/${course.slug}`} key={course.id}>
                  <div className="about-course-card-top"><span>COURSE {String(index + 1).padStart(2, "0")}</span><span className="about-course-arrow"><ArrowRight aria-hidden="true" /></span></div>
                  <div className="about-course-icon"><BookOpen aria-hidden="true" /></div>
                  <h3>{course.title}</h3>
                  <p>{course.description || "Explore the course overview, lessons and learning details."}</p>
                  <div className="about-course-meta">
                    {course.duration_label && <span>{course.duration_label}</span>}
                    {course.medium && <span>{course.medium}</span>}
                    <span>{course.price_inr === 0 ? "Free" : `₹${course.price_inr.toLocaleString("en-IN")}`}</span>
                  </div>
                  <span className="about-course-bottom">View course details <ArrowRight aria-hidden="true" /></span>
                </Link>
              ))}
            </div>
          ) : (
            <div className="about-course-empty">
              <BookOpen aria-hidden="true" />
              <div><h3>New courses are on the way</h3><p>Visit the course catalog to see what is currently available.</p></div>
              <Link href="/explore">Open course catalog <ArrowRight aria-hidden="true" /></Link>
            </div>
          )}
        </section>

        <section className="about-how-section" id="how-learning-works" aria-labelledby="about-how-heading">
          <div className="about-how-intro">
            <span className="about-eyebrow">A SIMPLE WAY TO KEEP GOING</span>
            <h2 id="about-how-heading">A course is a path, not a pile of videos.</h2>
            <p>PunjabSkillUp is designed to help you know what to learn next, follow the lesson, and make time to practise.</p>
          </div>
          <div className="about-learning-steps">
            {learningSteps.map(({ icon: Icon, number, title: stepTitle, copy }) => (
              <article className="about-learning-step" key={number}>
                <div className="about-step-heading"><span className="about-step-icon"><Icon aria-hidden="true" /></span><span>{number}</span></div>
                <h3>{stepTitle}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="about-helper-section" aria-labelledby="about-helper-heading">
          <div className="about-helper-visual" aria-hidden="true">
            <div className="about-helper-window">
              <div className="about-helper-window-head"><span /><span /><span /><b>LESSON STUDY HELPER</b></div>
              <div className="about-helper-question">Can you explain that in a simpler way?</div>
              <div className="about-helper-answer"><span><Sparkles /></span><div><b>Let’s break it down.</b><i /><i /><i className="about-helper-line-short" /></div></div>
              <div className="about-helper-chips"><span>Summarise lesson</span><span>Make a quiz</span></div>
            </div>
            <div className="about-helper-badge"><BrainCircuit aria-hidden="true" /> Built around the lesson</div>
          </div>
          <div className="about-helper-copy">
            <span className="about-eyebrow">A HELPER, RIGHT WHERE YOU LEARN</span>
            <h2 id="about-helper-heading">Understand the lesson you are on.</h2>
            <p>When you need a second explanation or a quick review, the AI study helper can work with the lesson you are watching.</p>
            <ul>
              <li><span>01</span>Review a lesson with a summary</li>
              <li><span>02</span>Ask a question about what was taught</li>
              <li><span>03</span>Check your understanding with a quiz</li>
            </ul>
            <Link className="about-inline-link" href="/how-it-works">See how PunjabSkillUp works <ArrowRight aria-hidden="true" /></Link>
          </div>
        </section>

        <section className="about-audience-section" aria-labelledby="about-audience-heading">
          <div><span className="about-eyebrow">YOUR NEXT STEP STARTS HERE</span><h2 id="about-audience-heading">Learning for wherever you are starting.</h2></div>
          <p>Begin with a new subject, strengthen a skill you already use, or teach what you know. Find a course that makes the next step feel clear.</p>
          <div className="about-audience-links">
            <Link href="/topics/ai-and-ml"><BrainCircuit aria-hidden="true" /> AI and machine learning <ArrowRight aria-hidden="true" /></Link>
            <Link href="/topics/web-development"><MonitorSmartphone aria-hidden="true" /> Web development <ArrowRight aria-hidden="true" /></Link>
            <Link href="/teach"><Video aria-hidden="true" /> Teach on PunjabSkillUp <ArrowRight aria-hidden="true" /></Link>
          </div>
        </section>

        <section className="about-final-cta" aria-labelledby="about-final-heading">
          <div className="about-final-ornament"><span /><span /><span /></div>
          <div><span className="about-eyebrow">TAKE THE NEXT STEP</span><h2 id="about-final-heading">Find a skill worth building.</h2><p>Explore the courses available now and choose where you want to begin.</p></div>
          <Link className="about-button about-button-light" href="/explore">Explore courses <ArrowRight aria-hidden="true" /></Link>
        </section>
      </article>
    </PublicPageShell>
  );
}
