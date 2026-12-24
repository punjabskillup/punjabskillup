"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChartNoAxesColumn,
  Check,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  FileText,
  LockKeyhole,
  Play,
  UserRound,
  Video,
  Radio,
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
  joinFree = false,
}: {
  activePage?: "explore" | "free-lectures";
  returnTo?: string;
  joinFree?: boolean;
}) {
  const loginUrl = `/auth?mode=login&next=${encodeURIComponent(returnTo)}`;
  const signupUrl = `/auth?mode=signup&next=${encodeURIComponent(returnTo)}`;

  return (
    <header className={`course-public-header${joinFree ? " course-public-header-join-free" : ""}`}>
      <Link className="course-public-brand" href="/" aria-label="PunjabSkillUp home">
        Punjab<span>SkillUp</span>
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
        {!joinFree && <Link className="course-public-login" href={loginUrl}>Log in</Link>}
        <Link className="course-public-signup" href={signupUrl}>{joinFree ? "Join free" : "Sign up"}</Link>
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

function getShortDescription(description: string) {
  const normalized = description.replace(/\s+/g, " ").trim();
  if (normalized.length <= 200) return normalized;
  return `${normalized.slice(0, 197).trimEnd()}…`;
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
  const courseHighlights = chapters.slice(0, 3);
  const isAiEssentialsCourse = course.slug === "applied-ai-and-ml-essentials";
  const isCppCourse =
    course.slug === "dsa-in-cpp" || course.title.toLowerCase().includes("c++");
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
      return <Link className="course-public-primary" href={`/auth?mode=signup&next=${encodeURIComponent(`/courses/${course.id}`)}`}>{isAiEssentialsCourse ? "Join free to view courses" : course.price_inr === 0 ? "Enroll free" : "Enroll now"}<ArrowRight aria-hidden="true" /></Link>;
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

  if (isCppCourse || isAiEssentialsCourse) {
    const certificateImage = isCppCourse
      ? "/PunjabSkillUp%20C%2B%2B%20Certificate.png"
      : "/PunjabSkillUp%20Certificate.png";
    const certificateAlt = isCppCourse
      ? "PunjabSkillUp C++ course certificate sample"
      : "PunjabSkillUp AI and machine learning certificate sample";
    const outlineChapters = chapters.filter((chapter) =>
      chapter.lessons.some((lesson) => lesson.lesson_id && lesson.lesson_title),
    );
    const outlineLessonCount = outlineChapters.reduce(
      (count, chapter) =>
        count + chapter.lessons.filter((lesson) => lesson.lesson_id && lesson.lesson_title).length,
      0,
    );

    return (
      <div className="course-public-route">
        {signedIn ? <LearningNavigation name={learnerName || learnerEmail || "Learner"} /> : <PublicCourseHeader returnTo={`/courses/${course.id}`} joinFree={isAiEssentialsCourse} />}
        <main className="course-profile-page course-profile-outline-page">
          <section className="course-profile-section course-profile-cpp-outline" id="course-profile-topics">
            <header className="course-profile-section-heading">
              <span className="course-landing-kicker">COURSE OUTLINE</span>
              <h1>{course.title}</h1>
              <p>{outlineChapters.length} modules <span aria-hidden="true">·</span> {outlineLessonCount} lessons</p>
            </header>
            {outlineChapters.length > 0 ? (
              <div className="course-profile-outline-grid">
                {outlineChapters.map((chapter, index) => (
                  <details className="course-profile-module" key={chapter.id} open={index === 0}>
                    <summary>
                      <div className="course-profile-module-meta">
                        <span className="course-profile-module-number">MODULE {String(index + 1).padStart(2, "0")}</span>
                        <span className="course-profile-module-count">{chapter.lessons.length} {chapter.lessons.length === 1 ? "lesson" : "lessons"}</span>
                      </div>
                      <div className="course-profile-module-title">
                        <h2>{chapter.title}</h2>
                        <ChevronDown aria-hidden="true" />
                      </div>
                    </summary>
                    <ol>
                      {chapter.lessons.map((lesson, lessonIndex) => lesson.lesson_id && lesson.lesson_title ? (
                        <li key={lesson.lesson_id}>
                          <span>{String(lessonIndex + 1).padStart(2, "0")}</span>
                          <div><strong>{lesson.lesson_title}</strong><small>{getLessonTypeLabel(lesson.lesson_type)}{getDurationLabel(lesson.duration_seconds) ? ` · ${getDurationLabel(lesson.duration_seconds)}` : ""}</small></div>
                        </li>
                      ) : null)}
                    </ol>
                  </details>
                ))}
              </div>
            ) : (
              <div className="course-profile-empty-outline">
                The course outline is being prepared. Please check back soon.
              </div>
            )}
          </section>
          <section className="course-profile-certificate course-profile-outline-certificate" id="course-profile-certificate">
            <div>
              <span className="course-landing-kicker">CERTIFICATE PREVIEW</span>
              <h2>Certificate design</h2>
              <p>This is a sample preview. Learner-specific certificate details are added when a certificate is issued.</p>
            </div>
            <a className="course-profile-certificate-preview" href={certificateImage} target="_blank" rel="noreferrer" aria-label={`Open ${certificateAlt}`}>
              <Image src={certificateImage} alt={certificateAlt} width={2000} height={1415} unoptimized />
            </a>
          </section>
          <section className="course-profile-bottom course-profile-outline-bottom" aria-label="Course enrollment">
            <div>
              <span className="course-landing-kicker">COURSE FEE</span>
              <h2>{formatCoursePrice(course.price_inr)}</h2>
            </div>
            {enrollmentAction()}
          </section>
        </main>
      </div>
    );
  }

  if (isAiEssentialsCourse) {
    const courseProfile: {
      intro: string;
      why: [string, string][];
      topics: string[];
      projectTitle: string;
      projectDescription: string;
      certificateImage: string;
      certificateAlt: string;
    } = isAiEssentialsCourse
      ? {
          intro: "Make sense of artificial intelligence and machine learning—from how models learn from data to where these ideas can be applied.",
          why: [
            ["Build a clear foundation", "Understand the ideas behind AI and machine learning, and how they relate."],
            ["See what data can reveal", "Explore how patterns in data can help a model make predictions or group information."],
            ["Think beyond the model", "Learn to consider how a result is evaluated and where an AI approach may be useful."],
          ],
          topics: ["AI and machine learning foundations", "Learning from data", "Understanding model results"],
          projectTitle: "A small prediction workflow",
          projectDescription: "As an illustrative project idea, take a small dataset, define a prediction question, inspect a model’s results, and explain what those results do—and do not—tell you.",
          certificateImage: "/PunjabSkillUp%20Certificate.png",
          certificateAlt: "PunjabSkillUp AI and machine learning certificate sample",
        }
      : {
          intro: "Turn programming logic into efficient C++ solutions by learning how to organize data and choose an approach for a problem.",
          why: [
            ["Choose how to organize data", "See how different structures support different ways of storing and accessing information."],
            ["Plan a solution", "Break a problem into steps and select an algorithm that fits the task."],
            ["Compare trade-offs", "Reason about how an approach affects time, memory, and the clarity of your code."],
          ],
          topics: ["Core data structures", "Algorithms and problem solving", "Efficiency and trade-offs"],
          projectTitle: "A smarter library catalogue",
          projectDescription: "As an illustrative project idea, organize a small book catalogue, support search and updates, then compare how different data structures change those operations.",
          certificateImage: "/PunjabSkillUp%20C%2B%2B%20Certificate.png",
          certificateAlt: "PunjabSkillUp C++ course certificate sample",
        };
    const topics = courseHighlights.length
      ? courseHighlights.map((chapter) => ({
          title: chapter.title,
          detail: chapter.lessons.find((lesson) => lesson.lesson_title)?.lesson_title ?? "A key part of the course learning path.",
        }))
      : courseProfile.topics.map((title) => ({ title, detail: "A key idea explored in this course." }));

    return (
      <div className="course-public-route">
        {signedIn ? <LearningNavigation name={learnerName || learnerEmail || "Learner"} /> : <PublicCourseHeader returnTo={`/courses/${course.id}`} />}
        <main className={`course-profile-page${isAiEssentialsCourse ? " course-profile-ai-page" : ""}`}>
          <section className={`course-profile-hero${isAiEssentialsCourse ? " course-profile-ai-hero" : ""}`}>
            <div className="course-profile-hero-copy">
              {isAiEssentialsCourse ? <span className="course-profile-ai-badge">COURSE TOPIC</span> : <span className="course-landing-kicker">PUNJAB SKILLUP COURSE</span>}
              <h1>{isAiEssentialsCourse ? "Learn AI and machine learning, step by step." : course.title}</h1>
              <p>{isAiEssentialsCourse ? "From Python basics to building and using real models." : courseProfile.intro}</p>
              {isAiEssentialsCourse ? (
                <>
                  <ul className="course-profile-ai-benefits" aria-label="Course features">
                    <li><span><Video aria-hidden="true" /></span><strong>Video lessons you can watch anytime</strong></li>
                    <li><span><Radio aria-hidden="true" /></span><strong>Live classes</strong></li>
                    <li><span><ChartNoAxesColumn aria-hidden="true" /></span><strong>Quizzes and assignments to track progress</strong></li>
                  </ul>
                  <div className="course-profile-ai-cta">{enrollmentAction()}</div>
                </>
              ) : (
                <div className="course-profile-hero-links">
                  <a href="#course-profile-topics">Explore the course <ArrowRight aria-hidden="true" /></a>
                  <a href="#course-profile-certificate">View certificate <ArrowRight aria-hidden="true" /></a>
                </div>
              )}
            </div>
            {!isAiEssentialsCourse && <div className="course-profile-cover">
              {thumbnailUrl ? <Image src={thumbnailUrl} alt={`${course.title} course`} fill sizes="(max-width: 760px) 100vw, 45vw" priority unoptimized /> : <BookOpen aria-hidden="true" />}
            </div>}
          </section>
          <section className="course-profile-section" id="course-profile-why">
            <header className="course-profile-section-heading"><span className="course-landing-kicker">WHY THIS COURSE</span><h2>Build skills with purpose</h2><p>A focused introduction to the ideas and ways of thinking behind {isAiEssentialsCourse ? "applied AI and machine learning" : "data structures and algorithms"}.</p></header>
            <div className="course-profile-why-grid">
              {courseProfile.why.map(([title, description], index) => <article className="course-profile-why-card" key={title}><span>0{index + 1}</span><h3>{title}</h3><p>{description}</p></article>)}
            </div>
          </section>
          <section className="course-profile-section" id="course-profile-topics">
            <header className="course-profile-section-heading"><span className="course-landing-kicker">THE LEARNING PATH</span><h2>See what you’ll learn</h2><p>Explore the modules and lessons in this course before you enroll.</p></header>
            <div className="course-profile-topic-grid">
              {topics.map((topic, index) => <article className="course-profile-topic-card" key={`${topic.title}-${index}`}><span>0{index + 1}</span><h3>{topic.title}</h3><p>{topic.detail}</p></article>)}
            </div>
            {chapters.length > 0 && (
              <div className="course-profile-outline" aria-label="Full course outline">
                <header className="course-profile-outline-heading">
                  <div><strong>Full course outline</strong><span>Follow the course from foundations to applied work.</span></div>
                  <span className="course-profile-outline-total">{chapters.length} modules <i>·</i> {outline.filter((lesson) => lesson.lesson_id).length} lessons</span>
                </header>
                <div className="course-profile-outline-grid">
                  {chapters.map((chapter, index) => (
                    <article className="course-profile-module" key={chapter.id}>
                      <header>
                        <span className="course-profile-module-number">MODULE {String(index + 1).padStart(2, "0")}</span>
                        <span className="course-profile-module-count">{chapter.lessons.length} {chapter.lessons.length === 1 ? "lesson" : "lessons"}</span>
                      </header>
                      <h3>{chapter.title}</h3>
                      <ol>
                        {chapter.lessons.map((lesson, lessonIndex) => lesson.lesson_id && lesson.lesson_title ? (
                          <li key={lesson.lesson_id}>
                            <span>{String(lessonIndex + 1).padStart(2, "0")}</span>
                            <div><strong>{lesson.lesson_title}</strong><small>{getLessonTypeLabel(lesson.lesson_type)}{getDurationLabel(lesson.duration_seconds) ? ` · ${getDurationLabel(lesson.duration_seconds)}` : ""}</small></div>
                          </li>
                        ) : null)}
                      </ol>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </section>
          <section className="course-profile-project" id="course-profile-project">
            <div className="course-profile-project-copy"><span className="course-landing-kicker">PROJECT IDEA · ILLUSTRATIVE</span><h2>{courseProfile.projectTitle}</h2><p>{courseProfile.projectDescription}</p><small>This is an example concept for the page, not a claim that this exact project is included in the course.</small></div>
            <div className="course-profile-project-steps" aria-label="Project flow"><span>01 <strong>Understand</strong></span><ArrowRight aria-hidden="true" /><span>02 <strong>Build</strong></span><ArrowRight aria-hidden="true" /><span>03 <strong>Reflect</strong></span></div>
          </section>
          <section className="course-profile-certificate" id="course-profile-certificate">
            <div><span className="course-landing-kicker">CERTIFICATE PREVIEW</span><h2>See the certificate design</h2><p>This is a sample preview. Learner-specific certificate details are added when a certificate is issued.</p><a className="course-profile-certificate-link" href={courseProfile.certificateImage} target="_blank" rel="noreferrer">Open certificate sample <ArrowRight aria-hidden="true" /></a></div>
            <a className="course-profile-certificate-preview" href={courseProfile.certificateImage} target="_blank" rel="noreferrer" aria-label={`Open ${courseProfile.certificateAlt}`}>
              <Image src={courseProfile.certificateImage} alt={courseProfile.certificateAlt} width={2000} height={1415} unoptimized />
            </a>
          </section>
          <section className="course-profile-faq">
            <header className="course-profile-section-heading"><span className="course-landing-kicker">GOOD TO KNOW</span><h2>Course questions</h2></header>
            <details><summary>Can I review the topics before enrolling?<ChevronDown aria-hidden="true" /></summary><p>Yes. Open the course outline above to review the published topics and lessons.</p></details>
            <details><summary>Is the certificate image a completed certificate?<ChevronDown aria-hidden="true" /></summary><p>No. It is a design sample. Issued certificates display the learner’s details and verification information.</p></details>
            <details><summary>How do I enroll?<ChevronDown aria-hidden="true" /></summary><p>Use the enrollment button below. If you’re not signed in, you’ll be guided to create or access your account first.</p></details>
          </section>
          <section className="course-profile-bottom">
            <div><span className="course-landing-kicker">READY TO BEGIN?</span><h2>Start learning with PunjabSkillUp</h2><p>Course fee · {formatCoursePrice(course.price_inr)}</p></div>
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

  return (
    <div className="course-public-route">
      {signedIn ? <LearningNavigation name={learnerName || learnerEmail || "Learner"} /> : <PublicCourseHeader returnTo={`/courses/${course.id}`} />}
      <main className="course-landing-main">
        <section className="course-landing-hero" id="course-overview">
          <div className="course-landing-hero-copy">
            <span className="course-landing-kicker">PUNJAB SKILLUP COURSE</span>
            <h1>{course.title}</h1>
            <p>{getShortDescription(course.description)}</p>
            <a className="course-landing-text-link" href="#course-curriculum">Explore the curriculum <ArrowRight aria-hidden="true" /></a>
          </div>
          <aside className="course-landing-enrollment">
            <div className="course-landing-cover">
              {thumbnailUrl ? <Image src={thumbnailUrl} alt={`${course.title} course`} fill sizes="(max-width: 760px) 100vw, 38vw" priority unoptimized /> : <BookOpen aria-hidden="true" />}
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
            <span className="course-landing-kicker">A LOOK INSIDE</span>
            <h2>Explore key topics</h2>
            <p>A few highlights from this course’s learning path.</p>
          </header>
          <div className="course-landing-feature-grid course-landing-topic-grid">
            {courseHighlights.map((chapter, index) => (
              <article className="course-landing-feature" key={chapter.id}>
                <span className="course-landing-feature-number">0{index + 1}</span>
                <h3>{chapter.title}</h3>
                {chapter.lessons[0]?.lesson_title && <p>Starts with {chapter.lessons[0].lesson_title}</p>}
              </article>
            ))}
            {!courseHighlights.length && <article className="course-landing-feature"><h3>Course overview</h3><p>{course.description}</p></article>}
          </div>
        </section>

        <section className="course-landing-section course-landing-curriculum" id="course-curriculum">
          <header className="course-landing-section-heading course-landing-curriculum-heading">
            <div><span className="course-landing-kicker">WHAT YOU’LL LEARN</span><h2>Course curriculum</h2><p>Browse the topics covered in this course.</p></div>
          </header>
          <div className="course-landing-curriculum-list">
            {chapters.length ? chapters.map((chapter, chapterIndex) => (
              <details className="course-public-chapter" key={chapter.id}>
                <summary>
                  <ChevronDown aria-hidden="true" />
                  <span><small>CHAPTER {String(chapterIndex + 1).padStart(2, "0")}</small><strong>{chapter.title}</strong></span>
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
            <details><summary>What is included in this course?<ChevronDown aria-hidden="true" /></summary><p>The course includes the topics shown in the published curriculum. You can review the learning path above before enrolling.</p></details>
            <details><summary>How do I access the lessons?<ChevronDown aria-hidden="true" /></summary><p>Sign in and enroll in the course. Once enrollment is confirmed, open the course from your learning space.</p></details>
            <details><summary>Can I preview a lesson before enrolling?<ChevronDown aria-hidden="true" /></summary><p>{hasPreview ? "Yes. Lessons marked Free preview can be opened before enrollment." : "This course does not currently have a free preview lesson."}</p></details>
            <details><summary>Can I continue learning later?<ChevronDown aria-hidden="true" /></summary><p>Yes. Sign in to return to your course and continue from your learning space.</p></details>
          </div>
        </section>

        <section className="course-landing-bottom-cta">
          <div><span className="course-landing-kicker">READY TO START?</span><h2>Begin learning with {course.title}</h2><p>Course fee · {formatCoursePrice(course.price_inr)}</p></div>
          {enrollmentAction()}
        </section>

        <div className="course-public-mobile-enroll"><span><small>Course fee</small><strong>{formatCoursePrice(course.price_inr)}</strong></span><div>{enrollmentAction()}</div></div>
      </main>
    </div>
  );
}
