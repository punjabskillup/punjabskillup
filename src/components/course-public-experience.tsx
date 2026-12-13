"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  FileText,
  LockKeyhole,
  Play,
  UserRound,
} from "lucide-react";
import { EnrollButton } from "@/components/enroll-button";
import { LearningNavigation } from "@/components/learning-navigation";
import { PaidEnrollButton } from "@/components/paid-enroll-button";
import { formatCoursePrice } from "@/lib/courses";

type CourseDetails = {
  id: string;
  slug: string;
  title: string;
  description: string;
  price_inr: number;
  thumbnail_path: string | null;
  chapter_count: number;
  lesson_count: number;
};

type OutlineRow = {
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

type Instructor = {
  full_name: string;
  role: string;
};

type LiveClass = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  time_zone: string;
  meet_url: string | null;
  status: "scheduled" | "cancelled";
  is_upcoming: boolean;
};

type CoursePublicExperienceProps = {
  course: CourseDetails;
  outline: OutlineRow[];
  instructors: Instructor[];
  thumbnailUrl: string | null;
  signedIn: boolean;
  enrolled: boolean;
  learnerName: string;
  learnerEmail: string;
  learnerPhone: string;
  liveClasses: LiveClass[];
  liveClassesError: boolean;
};

function liveClassTime(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(value));
}

export function PublicCourseHeader({
  activePage,
  returnTo = "/explore",
}: {
  activePage?: "explore" | "free-lectures";
  returnTo?: string;
}) {
  const loginUrl = `/auth?mode=login&next=${encodeURIComponent(returnTo)}`;
  const signupUrl = `/auth?mode=signup&next=${encodeURIComponent(returnTo)}`;

  return (
    <header className="course-public-header">
      <Link className="course-public-brand" href="/" aria-label="PunjabSkillUp home">
        Punjab<span>Skill</span>Up
      </Link>
      <nav aria-label="Course navigation">
        <Link href="/explore" aria-current={activePage === "explore" ? "page" : undefined}>
          Explore
        </Link>
        <Link
          href="/free-lectures"
          aria-current={activePage === "free-lectures" ? "page" : undefined}
        >
          Free lectures
        </Link>
      </nav>
      <div className="course-public-header-actions">
        <Link className="course-public-login" href={loginUrl}>Log in</Link>
        <Link className="course-public-signup" href={signupUrl}>Sign up</Link>
      </div>
    </header>
  );
}

function getChapters(outline: OutlineRow[]) {
  const chapters = new Map<string, { id: string; title: string; lessons: OutlineRow[] }>();
  for (const row of outline) {
    let chapter = chapters.get(row.chapter_id);
    if (!chapter) {
      chapter = {
        id: row.chapter_id,
        title: row.chapter_title,
        lessons: [],
      };
      chapters.set(row.chapter_id, chapter);
    }
    if (row.lesson_id) {
      chapter.lessons.push(row);
    }
  }
  return [...chapters.values()];
}

function getLessonTypeLabel(type: string | null) {
  switch (type) {
    case "video":
      return "Video";
    case "text":
      return "Text";
    case "quiz":
      return "Quiz";
    case "assignment":
      return "Assignment";
    case "material":
      return "Material";
    default:
      return "Lesson";
  }
}

function getLessonIcon(type: string | null) {
  switch (type) {
    case "video":
      return Play;
    case "quiz":
      return CircleHelp;
    case "assignment":
      return ClipboardList;
    case "material":
      return FileText;
    default:
      return BookOpen;
  }
}

function getDurationLabel(seconds: number | null) {
  if (!seconds) return null;
  const minutes = Math.max(1, Math.round(seconds / 60));
  return `${minutes} min`;
}

function getLessonHref(courseId: string, lessonId: string, signedIn: boolean) {
  const lessonPath = `/courses/${courseId}/lectures/${lessonId}`;
  return signedIn
    ? lessonPath
    : `/auth?mode=login&next=${encodeURIComponent(lessonPath)}`;
}

export function CoursePublicExperience({
  course,
  outline,
  instructors,
  thumbnailUrl,
  signedIn,
  enrolled,
  learnerName,
  learnerEmail,
  learnerPhone,
  liveClasses,
  liveClassesError,
}: CoursePublicExperienceProps) {
  const [activeTab, setActiveTab] = useState<"overview" | "curriculum" | "instructors">(
    "curriculum",
  );
  const chapters = getChapters(outline);
  const nextLesson = outline.find(
    (lesson) => lesson.lesson_id && (enrolled || lesson.is_free_preview),
  );
  const nextHref =
    nextLesson?.lesson_id && signedIn
      ? `/courses/${course.id}/lectures/${nextLesson.lesson_id}`
      : `/auth?mode=login&next=${encodeURIComponent(`/courses/${course.id}`)}`;
  const firstLesson = outline.find((lesson) => lesson.lesson_id);
  const firstLessonHref = firstLesson?.lesson_id
    ? `/courses/${course.id}/lectures/${firstLesson.lesson_id}`
    : undefined;
  const upcomingClasses = liveClasses
    .filter((liveClass) => liveClass.is_upcoming)
    .sort(
      (a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at),
    );
  const classHistory = liveClasses
    .filter((liveClass) => !liveClass.is_upcoming)
    .sort(
      (a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at),
    );

  function renderLiveClass(liveClass: LiveClass, isHistory: boolean) {
    const canJoin =
      !isHistory &&
      liveClass.status === "scheduled" &&
      Boolean(liveClass.meet_url);
    return (
      <li
        className={`course-public-live-class${isHistory ? " is-history" : ""}`}
        key={liveClass.id}
      >
        <div>
          <strong>{liveClass.title}</strong>
          <time dateTime={liveClass.starts_at}>
            {liveClassTime(liveClass.starts_at, liveClass.time_zone)}
            {" – "}
            {liveClassTime(liveClass.ends_at, liveClass.time_zone)}
          </time>
          {liveClass.description && <p>{liveClass.description}</p>}
        </div>
        {canJoin && liveClass.meet_url ? (
          <a href={liveClass.meet_url} target="_blank" rel="noreferrer">
            Join Meet <ArrowRight aria-hidden="true" />
          </a>
        ) : (
          <span className="course-public-live-class-status">
            {liveClass.status === "cancelled"
              ? "Cancelled"
              : isHistory
                ? "Past class"
                : "Enroll to join"}
          </span>
        )}
      </li>
    );
  }

  function enrollmentAction() {
    if (enrolled) {
      return (
        <Link className="course-public-primary" href={nextHref}>
          Continue learning <ArrowRight aria-hidden="true" />
        </Link>
      );
    }
    if (!signedIn) {
      return (
        <Link className="course-public-primary" href={`/auth?mode=signup&next=${encodeURIComponent(`/courses/${course.id}`)}`}>
          {course.price_inr === 0 ? "Enroll free" : "Enroll now"}
        </Link>
      );
    }
    if (course.price_inr === 0) {
      return <EnrollButton courseId={course.id} firstLessonHref={firstLessonHref} />;
    }
    return (
      <PaidEnrollButton
        courseId={course.id}
        courseTitle={course.title}
        priceInr={course.price_inr}
        firstLessonHref={firstLessonHref}
        initialEmail={learnerEmail}
        initialName={learnerName}
        initialPhone={learnerPhone}
      />
    );
  }

  return (
    <div className="course-public-route">
      {signedIn ? (
        <LearningNavigation name={learnerName || learnerEmail || "Learner"} />
      ) : (
        <PublicCourseHeader returnTo={`/courses/${course.id}`} />
      )}

      <main className="course-public-main">
        <div className="course-public-mobile-hero">
          {thumbnailUrl ? (
            <Image
              src={thumbnailUrl}
              alt=""
              fill
              sizes="100vw"
              priority
              unoptimized
            />
          ) : (
            <BookOpen aria-hidden="true" />
          )}
          <span>{formatCoursePrice(course.price_inr)}</span>
        </div>
        <div className="course-public-breadcrumbs">
          <Link href="/explore">Explore</Link>
          <span aria-hidden="true">›</span>
          <span>{course.title}</span>
        </div>

        <section className="course-public-heading" aria-labelledby="course-public-title">
          <div className="course-public-title-row">
            <div>
              <span className="course-public-price-mobile">{formatCoursePrice(course.price_inr)}</span>
              <h1 id="course-public-title">{course.title}</h1>
              <p>{course.description}</p>
            </div>
            <span className="course-public-price-desktop">{formatCoursePrice(course.price_inr)}</span>
          </div>
          <div className="course-public-tabs" role="tablist" aria-label="Course information">
            {([
              ["overview", "Overview"],
              ["curriculum", "Curriculum"],
              ["instructors", "Instructors"],
            ] as const).map(([tab, label]) => (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                aria-controls={`course-tab-${tab}`}
                id={`course-tab-button-${tab}`}
                className={activeTab === tab ? "is-active" : ""}
                onClick={() => setActiveTab(tab)}
                key={tab}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        {activeTab === "overview" && (
          <section
            className="course-public-overview"
            id="course-tab-overview"
            role="tabpanel"
            aria-labelledby="course-tab-button-overview"
          >
            <div className="course-public-overview-image">
              {thumbnailUrl ? (
                <Image
                  src={thumbnailUrl}
                  alt=""
                  fill
                  sizes="(max-width: 760px) 100vw, 56vw"
                  unoptimized
                />
              ) : (
                <BookOpen aria-hidden="true" />
              )}
            </div>
            <div className="course-public-overview-copy">
              <span className="eyebrow">ABOUT THIS COURSE</span>
              <h2>What you&apos;ll learn</h2>
              <p>{course.description}</p>
              <ul>
                <li><Check aria-hidden="true" /> {course.lesson_count} lessons across {course.chapter_count} chapters</li>
                <li><Check aria-hidden="true" /> Learn at your own pace</li>
                <li><Check aria-hidden="true" /> Progress and notes saved to your account</li>
              </ul>
            </div>
          </section>
        )}

        {activeTab === "curriculum" && (
          <div
            className="course-public-layout"
            id="course-tab-curriculum"
            role="tabpanel"
            aria-labelledby="course-tab-button-curriculum"
          >
            <section className="course-public-curriculum" aria-label="Course content">
              <h2 className="course-public-section-heading">Course content</h2>
              {(liveClasses.length > 0 || liveClassesError) && (
                <section className="course-public-live-classes" aria-labelledby="course-live-classes-heading">
                  <h3 id="course-live-classes-heading">Live class timeline</h3>
                  {liveClassesError && (
                    <p className="course-public-live-classes-error" role="alert">
                      The live-class schedule is temporarily unavailable. Course
                      lessons are still accessible.
                    </p>
                  )}
                  {upcomingClasses.length > 0 && (
                    <>
                      <h4>Upcoming</h4>
                      <ul>{upcomingClasses.map((liveClass) => renderLiveClass(liveClass, false))}</ul>
                    </>
                  )}
                  {classHistory.length > 0 && (
                    <div className="course-public-class-history">
                      <h4>Past class history ({classHistory.length})</h4>
                      <ul>{classHistory.map((liveClass) => renderLiveClass(liveClass, true))}</ul>
                    </div>
                  )}
                </section>
              )}
              {chapters.length ? (
                chapters.map((chapter, chapterIndex) => (
                  <details className="course-public-chapter" key={chapter.id} open={chapterIndex === 0}>
                    <summary>
                      <ChevronDown aria-hidden="true" />
                      <span>
                        <small>CHAPTER {chapterIndex + 1}</small>
                        <strong>{chapter.title}</strong>
                      </span>
                      <span className="course-public-chapter-count">
                        {chapter.lessons.length} {chapter.lessons.length === 1 ? "lesson" : "lessons"}
                      </span>
                    </summary>
                    <ol>
                      {chapter.lessons.map((lesson) => {
                        if (!lesson.lesson_id || !lesson.lesson_title) return null;
                        const LessonIcon = getLessonIcon(lesson.lesson_type);
                        const canPlay = signedIn && (enrolled || lesson.is_free_preview);
                        const href = getLessonHref(course.id, lesson.lesson_id, signedIn);
                        const duration = getDurationLabel(lesson.duration_seconds);
                        const lessonType = getLessonTypeLabel(lesson.lesson_type);
                        const lessonRow = (
                          <>
                            <span className="course-public-lesson-icon" aria-hidden="true">
                              {canPlay ? <LessonIcon /> : <LockKeyhole />}
                            </span>
                            <span className="course-public-lesson-copy">
                              <strong>{lesson.lesson_title}</strong>
                              <small>
                                <LessonIcon aria-hidden="true" />
                                {lessonType}{duration ? ` · ${duration}` : ""}
                              </small>
                            </span>
                            {lesson.is_free_preview && (
                              <span className="course-public-preview-badge">Free preview</span>
                            )}
                            {!canPlay && (
                              <span className="course-public-locked-label">
                                {!signedIn && lesson.is_free_preview
                                  ? "Sign in to preview"
                                  : "Enroll to unlock"}
                              </span>
                            )}
                          </>
                        );

                        return (
                          <li
                            className={!canPlay ? "is-locked" : ""}
                            key={lesson.lesson_id}
                          >
                            {canPlay || lesson.is_free_preview ? (
                              <Link href={href}>{lessonRow}</Link>
                            ) : (
                              <div aria-label={`${lesson.lesson_title}, locked`}>
                                {lessonRow}
                              </div>
                            )}
                          </li>
                        );
                      })}
                      {chapter.lessons.length === 0 && (
                        <li className="course-public-empty-chapter">Lessons coming soon.</li>
                      )}
                    </ol>
                  </details>
                ))
              ) : (
                <div className="course-public-empty">
                  <h2>Course content coming soon</h2>
                  <p>The instructor is preparing the first lessons.</p>
                </div>
              )}
            </section>

            <aside className="course-public-sidebar">
              <section className="course-public-enrollment-card">
                <span className="eyebrow">PRICE</span>
                <h2>{formatCoursePrice(course.price_inr)}</h2>
                <p>{course.chapter_count} chapters · {course.lesson_count} lessons</p>
                {enrollmentAction()}
                {!signedIn && (
                  <p className="course-public-login-hint">
                    Already have an account?{" "}
                    <Link href={`/auth?mode=login&next=${encodeURIComponent(`/courses/${course.id}`)}`}>
                      Log in
                    </Link>
                  </p>
                )}
                <hr />
                <h3>This course includes</h3>
                <ul>
                  <li><Check aria-hidden="true" /> Video, text and quiz lessons</li>
                  <li><Check aria-hidden="true" /> Learn at your own pace</li>
                  <li><Check aria-hidden="true" /> Progress and notes saved to your account</li>
                </ul>
              </section>
              {instructors.length > 0 && (
                <section className="course-public-instructors-card">
                  <h2>Instructors</h2>
                  {instructors.map((instructor, index) => (
                    <div className="course-public-instructor" key={`${instructor.full_name}-${index}`}>
                      <span className="course-public-instructor-avatar" aria-hidden="true">
                        {instructor.full_name.trim().charAt(0).toUpperCase() || <UserRound />}
                      </span>
                      <strong>{instructor.full_name}</strong>
                      <span>{instructor.role === "owner" ? "Owner" : "Instructor"}</span>
                    </div>
                  ))}
                </section>
              )}
            </aside>
          </div>
        )}

        {activeTab === "instructors" && (
          <section
            className="course-public-instructors-panel"
            id="course-tab-instructors"
            role="tabpanel"
            aria-labelledby="course-tab-button-instructors"
          >
            {instructors.map((instructor, index) => (
              <div className="course-public-instructor" key={`${instructor.full_name}-${index}`}>
                <span className="course-public-instructor-avatar" aria-hidden="true">
                  {instructor.full_name.trim().charAt(0).toUpperCase() || <UserRound />}
                </span>
                <strong>{instructor.full_name}</strong>
                <span>{instructor.role === "owner" ? "Owner" : "Instructor"}</span>
              </div>
            ))}
          </section>
        )}

        <div className="course-public-mobile-enroll">
          <span>
            <small>Price</small>
            <strong>{formatCoursePrice(course.price_inr)}</strong>
          </span>
          <div>{enrollmentAction()}</div>
        </div>
      </main>
    </div>
  );
}

export function CourseLandingExperience(props: CoursePublicExperienceProps) {
  const {
    course,
    outline,
    instructors,
    thumbnailUrl,
    signedIn,
    enrolled,
    learnerName,
    learnerEmail,
    learnerPhone,
    liveClasses,
    liveClassesError,
  } = props;
  const chapters = getChapters(outline);
  const nextLesson = outline.find(
    (lesson) => lesson.lesson_id && (enrolled || lesson.is_free_preview),
  );
  const firstLesson = outline.find((lesson) => lesson.lesson_id);
  const firstLessonHref = firstLesson?.lesson_id
    ? `/courses/${course.id}/lectures/${firstLesson.lesson_id}`
    : undefined;
  const nextHref = nextLesson?.lesson_id && signedIn
    ? `/courses/${course.id}/lectures/${nextLesson.lesson_id}`
    : `/auth?mode=login&next=${encodeURIComponent(`/courses/${course.id}`)}`;
  const formats = [...new Set(
    chapters.flatMap((chapter) => chapter.lessons.map((lesson) => getLessonTypeLabel(lesson.lesson_type))),
  )];
  const hasPreview = outline.some((lesson) => lesson.is_free_preview);
  const upcomingClasses = liveClasses
    .filter((liveClass) => liveClass.is_upcoming)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const classHistory = liveClasses
    .filter((liveClass) => !liveClass.is_upcoming)
    .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));

  function enrollmentAction() {
    if (enrolled) {
      return <Link className="course-public-primary" href={nextHref}>Continue learning <ArrowRight aria-hidden="true" /></Link>;
    }
    if (!signedIn) {
      return <Link className="course-public-primary" href={`/auth?mode=signup&next=${encodeURIComponent(`/courses/${course.id}`)}`}>{course.price_inr === 0 ? "Enroll free" : "Enroll now"}<ArrowRight aria-hidden="true" /></Link>;
    }
    if (course.price_inr === 0) {
      return <EnrollButton courseId={course.id} firstLessonHref={firstLessonHref} />;
    }
    return (
      <PaidEnrollButton
        courseId={course.id}
        courseTitle={course.title}
        priceInr={course.price_inr}
        firstLessonHref={firstLessonHref}
        initialEmail={learnerEmail}
        initialName={learnerName}
        initialPhone={learnerPhone}
      />
    );
  }

  if (course.slug === "applied-ai-and-ml-essentials") {
    return (
      <div className="course-public-route">
        {signedIn ? <LearningNavigation name={learnerName || learnerEmail || "Learner"} /> : <PublicCourseHeader returnTo={`/courses/${course.id}`} />}
        <main className="applied-ai-page">
          <div className="course-landing-breadcrumbs"><Link href="/explore">Explore courses</Link><span aria-hidden="true">/</span><span>{course.title}</span></div>
          <section className="applied-ai-hero">
            <div className="applied-ai-copy">
              <span className="course-landing-kicker">PUNJAB SKILLUP</span>
              <h1>{course.title}</h1>
              <p>Build your understanding of artificial intelligence and machine learning with this focused course.</p>
              <div className="applied-ai-actions">
                {enrollmentAction()}
                <a className="applied-ai-certificate-link" href="#certificate-sample">View certificate sample <ArrowRight aria-hidden="true" /></a>
              </div>
            </div>
            <div className="applied-ai-cover">
              {thumbnailUrl ? <Image src={thumbnailUrl} alt={`${course.title} course`} fill sizes="(max-width: 760px) 100vw, 45vw" priority unoptimized /> : <BookOpen aria-hidden="true" />}
            </div>
          </section>
          <section className="applied-ai-certificate" id="certificate-sample">
            <div>
              <span className="course-landing-kicker">COURSE COMPLETION</span>
              <h2>A certificate to mark your achievement</h2>
              <p>Students who complete the course can receive a PunjabSkillUp certificate. Here is a sample of the certificate design.</p>
              <a className="applied-ai-certificate-link" href="/PunjabSkillUp%20Certificate.png" target="_blank" rel="noreferrer">Open certificate sample <ArrowRight aria-hidden="true" /></a>
            </div>
            <a className="applied-ai-certificate-preview" href="/PunjabSkillUp%20Certificate.png" target="_blank" rel="noreferrer" aria-label="Open PunjabSkillUp certificate sample">
              <Image src="/PunjabSkillUp%20Certificate.png" alt="PunjabSkillUp certificate sample" width={2000} height={1414} unoptimized />
            </a>
          </section>
          <section className="applied-ai-bottom">
            <div><span className="course-landing-kicker">READY TO BEGIN?</span><h2>Start learning with PunjabSkillUp</h2><p>{formatCoursePrice(course.price_inr)}</p></div>
            {enrollmentAction()}
          </section>
        </main>
      </div>
    );
  }

  function renderLiveClass(liveClass: LiveClass, isHistory: boolean) {
    const canJoin = !isHistory && liveClass.status === "scheduled" && Boolean(liveClass.meet_url);
    return (
      <li className={`course-public-live-class${isHistory ? " is-history" : ""}`} key={liveClass.id}>
        <div>
          <strong>{liveClass.title}</strong>
          <time dateTime={liveClass.starts_at}>{liveClassTime(liveClass.starts_at, liveClass.time_zone)} – {liveClassTime(liveClass.ends_at, liveClass.time_zone)}</time>
          {liveClass.description && <p>{liveClass.description}</p>}
        </div>
        {canJoin && liveClass.meet_url ? (
          <a href={liveClass.meet_url} target="_blank" rel="noreferrer">Join Meet <ArrowRight aria-hidden="true" /></a>
        ) : (
          <span className="course-public-live-class-status">{liveClass.status === "cancelled" ? "Cancelled" : isHistory ? "Past class" : "Enroll to join"}</span>
        )}
      </li>
    );
  }

  const features = [
    {
      Icon: BookOpen,
      title: "A clear learning path",
      description: `${course.chapter_count} chapters and ${course.lesson_count} lessons, organized into a course outline.`,
    },
    {
      Icon: ClipboardList,
      title: "Learn in different formats",
      description: formats.length ? `This course includes ${formats.join(", ").toLowerCase()} lessons.` : "Course lessons and materials are grouped by chapter.",
    },
    {
      Icon: Check,
      title: "Learn at your pace",
      description: "Study when it works for you and return to your course from your account.",
    },
    {
      Icon: hasPreview ? Play : FileText,
      title: hasPreview ? "Preview before enrolling" : "See what you will study",
      description: hasPreview ? "Open the free preview lessons to get a feel for the course." : "Review the chapters and lessons before choosing to enroll.",
    },
  ];

  return (
    <div className="course-public-route">
      {signedIn ? <LearningNavigation name={learnerName || learnerEmail || "Learner"} /> : <PublicCourseHeader returnTo={`/courses/${course.id}`} />}
      <main className="course-landing-main">
        <div className="course-landing-breadcrumbs"><Link href="/explore">Explore courses</Link><span aria-hidden="true">/</span><span>{course.title}</span></div>

        <section className="course-landing-hero" id="course-overview">
          <div className="course-landing-hero-copy">
            <span className="course-landing-kicker">PUNJAB SKILLUP COURSE</span>
            <h1>{course.title}</h1>
            <p>{course.description}</p>
            <div className="course-landing-stats" aria-label="Course facts">
              <span><BookOpen aria-hidden="true" /><strong>{course.chapter_count}</strong> chapters</span>
              <span><Play aria-hidden="true" /><strong>{course.lesson_count}</strong> lessons</span>
              {hasPreview && <span><Check aria-hidden="true" />Free preview available</span>}
            </div>
            <a className="course-landing-text-link" href="#course-curriculum">Explore the curriculum <ArrowRight aria-hidden="true" /></a>
          </div>
          <aside className="course-landing-enrollment">
            <div className="course-landing-cover">
              {thumbnailUrl ? <Image src={thumbnailUrl} alt={`${course.title} course`} fill sizes="(max-width: 760px) 100vw, 38vw" priority unoptimized /> : <BookOpen aria-hidden="true" />}
            </div>
            <div className="course-landing-enrollment-copy">
              <span className="eyebrow">COURSE FEE</span>
              <strong className="course-landing-price">{formatCoursePrice(course.price_inr)}</strong>
              {enrollmentAction()}
              {!signedIn && <p className="course-public-login-hint">Already have an account? <Link href={`/auth?mode=login&next=${encodeURIComponent(`/courses/${course.id}`)}`}>Log in</Link></p>}
              {enrolled && <p className="course-public-login-hint">You’re enrolled in this course.</p>}
            </div>
          </aside>
        </section>

        <nav className="course-landing-nav" aria-label="On this page">
          <a href="#why-this-course">Why this course</a>
          <a href="#course-curriculum">Curriculum</a>
          {instructors.length > 0 && <a href="#course-instructors">Instructors</a>}
          {(liveClasses.length > 0 || liveClassesError) && <a href="#course-live-classes">Live classes</a>}
          <a href="#course-faq">FAQs</a>
        </nav>

        <section className="course-landing-section" id="why-this-course">
          <header className="course-landing-section-heading">
            <span className="course-landing-kicker">WHY THIS COURSE</span>
            <h2>A practical way to build your skills</h2>
            <p>Get a clear view of the learning path, lesson formats, and course access before you enroll.</p>
          </header>
          <div className="course-landing-feature-grid">
            {features.map(({ Icon, title, description }, index) => (
              <article className="course-landing-feature" key={title}>
                <span className="course-landing-feature-icon"><Icon aria-hidden="true" /></span>
                <span className="course-landing-feature-number">0{index + 1}</span>
                <h3>{title}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="course-landing-section course-landing-curriculum" id="course-curriculum">
          <header className="course-landing-section-heading course-landing-curriculum-heading">
            <div><span className="course-landing-kicker">WHAT YOU’LL LEARN</span><h2>Course curriculum</h2><p>Explore the chapters and lessons included in this course.</p></div>
            <span className="course-landing-count">{course.chapter_count} chapters <i aria-hidden="true">·</i> {course.lesson_count} lessons</span>
          </header>
          <div className="course-landing-curriculum-list">
            {chapters.length ? chapters.map((chapter, chapterIndex) => (
              <details className="course-public-chapter" key={chapter.id} open={chapterIndex === 0}>
                <summary>
                  <ChevronDown aria-hidden="true" />
                  <span><small>CHAPTER {String(chapterIndex + 1).padStart(2, "0")}</small><strong>{chapter.title}</strong></span>
                  <span className="course-public-chapter-count">{chapter.lessons.length} {chapter.lessons.length === 1 ? "lesson" : "lessons"}</span>
                </summary>
                <ol>
                  {chapter.lessons.map((lesson) => {
                    if (!lesson.lesson_id || !lesson.lesson_title) return null;
                    const LessonIcon = getLessonIcon(lesson.lesson_type);
                    const canPlay = signedIn && (enrolled || lesson.is_free_preview);
                    const href = getLessonHref(course.id, lesson.lesson_id, signedIn);
                    const duration = getDurationLabel(lesson.duration_seconds);
                    const row = <>
                      <span className="course-public-lesson-icon" aria-hidden="true">{canPlay ? <LessonIcon /> : <LockKeyhole />}</span>
                      <span className="course-public-lesson-copy"><strong>{lesson.lesson_title}</strong><small><LessonIcon aria-hidden="true" />{getLessonTypeLabel(lesson.lesson_type)}{duration ? ` · ${duration}` : ""}</small></span>
                      {lesson.is_free_preview && <span className="course-public-preview-badge">Free preview</span>}
                      {!canPlay && <span className="course-public-locked-label">{!signedIn && lesson.is_free_preview ? "Sign in to preview" : "Enroll to unlock"}</span>}
                    </>;
                    return <li className={!canPlay ? "is-locked" : ""} key={lesson.lesson_id}>{canPlay || lesson.is_free_preview ? <Link href={href}>{row}</Link> : <div aria-label={`${lesson.lesson_title}, locked`}>{row}</div>}</li>;
                  })}
                  {chapter.lessons.length === 0 && <li className="course-public-empty-chapter">Lessons coming soon.</li>}
                </ol>
              </details>
            )) : (
              <div className="course-public-empty"><h3>Course content is being prepared</h3><p>The chapter outline will appear here once it is published.</p></div>
            )}
          </div>
        </section>

        {instructors.length > 0 && (
          <section className="course-landing-section" id="course-instructors">
            <header className="course-landing-section-heading"><span className="course-landing-kicker">YOUR INSTRUCTORS</span><h2>Learn with course instructors</h2><p>Meet the people assigned to guide this course.</p></header>
            <div className="course-landing-instructor-grid">
              {instructors.map((instructor, index) => <article className="course-landing-instructor" key={`${instructor.full_name}-${index}`}>
                <span className="course-public-instructor-avatar" aria-hidden="true">{instructor.full_name.trim().charAt(0).toUpperCase() || <UserRound />}</span>
                <div><strong>{instructor.full_name}</strong><span>{instructor.role === "owner" ? "Course owner" : "Instructor"}</span></div>
              </article>)}
            </div>
          </section>
        )}

        {(liveClasses.length > 0 || liveClassesError) && (
          <section className="course-landing-section" id="course-live-classes">
            <header className="course-landing-section-heading"><span className="course-landing-kicker">LEARN TOGETHER</span><h2>Live class schedule</h2><p>Check upcoming sessions and past class details.</p></header>
            <div className="course-public-live-classes">
              {liveClassesError && <p className="course-public-live-classes-error" role="alert">The live-class schedule is temporarily unavailable.</p>}
              {upcomingClasses.length > 0 && <><h3>Upcoming</h3><ul>{upcomingClasses.map((item) => renderLiveClass(item, false))}</ul></>}
              {classHistory.length > 0 && <div className="course-public-class-history"><h3>Past sessions</h3><ul>{classHistory.map((item) => renderLiveClass(item, true))}</ul></div>}
              {!upcomingClasses.length && !classHistory.length && !liveClassesError && <p>No live sessions are scheduled yet.</p>}
            </div>
          </section>
        )}

        <section className="course-landing-section course-landing-faq" id="course-faq">
          <header className="course-landing-section-heading"><span className="course-landing-kicker">GOOD TO KNOW</span><h2>Frequently asked questions</h2></header>
          <div className="course-landing-faq-list">
            <details><summary>What is included in this course?<ChevronDown aria-hidden="true" /></summary><p>The course contains {course.chapter_count} chapters and {course.lesson_count} published lessons. Lesson formats include {formats.length ? formats.join(", ").toLowerCase() : "course content organized by chapter"}.</p></details>
            <details><summary>How do I access the lessons?<ChevronDown aria-hidden="true" /></summary><p>Sign in and enroll in the course. Once enrollment is confirmed, open the course from your learning space.</p></details>
            <details><summary>Can I preview a lesson before enrolling?<ChevronDown aria-hidden="true" /></summary><p>{hasPreview ? "Yes. Lessons marked Free preview can be opened before enrollment." : "This course does not currently have a free preview lesson."}</p></details>
            <details><summary>Can I continue learning later?<ChevronDown aria-hidden="true" /></summary><p>Yes. Sign in to return to your course and continue from your learning space.</p></details>
          </div>
        </section>

        <section className="course-landing-bottom-cta">
          <div><span className="course-landing-kicker">READY TO START?</span><h2>Begin learning with {course.title}</h2><p>Enroll to unlock the published course lessons.</p></div>
          {enrollmentAction()}
        </section>

        <div className="course-public-mobile-enroll"><span><small>Course fee</small><strong>{formatCoursePrice(course.price_inr)}</strong></span><div>{enrollmentAction()}</div></div>
      </main>
    </div>
  );
}
