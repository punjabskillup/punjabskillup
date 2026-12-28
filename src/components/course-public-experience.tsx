"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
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
  LogIn,
  Play,
  UserRoundPlus,
  UserRound,
  Video,
  Radio,
} from "lucide-react";
import { CourseEnrollmentRequestButton } from "@/components/course-enrollment-request-button";
import { LearningNavigation } from "@/components/learning-navigation";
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
        <Image src="/punjabskillup_logo.png" alt="" width={34} height={34} priority />
        <span className="course-public-wordmark">Punjab<span>SkillUp</span></span>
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
    return (
      <CourseEnrollmentRequestButton
        courseId={course.id}
        courseTitle={course.title}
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
    signedIn,
    enrolled,
    learnerName,
    learnerEmail,
    learnerPhone,
  } = props;
  const [lockedLesson, setLockedLesson] = useState<OutlineRow | null>(null);
  const accessDialogCloseRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!lockedLesson) return;
    accessDialogCloseRef.current?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLockedLesson(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [lockedLesson]);
  const chapters = getChapters(outline);
  const isCppCourse = course.slug === "dsa-in-cpp" || course.title.toLowerCase().includes("c++");
  const certificateImage = isCppCourse
    ? "/PunjabSkillUp%20C%2B%2B%20Certificate.png"
    : "/PunjabSkillUp%20Certificate.png";
  const certificateAlt = isCppCourse
    ? "PunjabSkillUp C++ course certificate sample"
    : "PunjabSkillUp course certificate sample";
  const lessonCount = outline.filter((lesson) => lesson.lesson_id && lesson.lesson_title).length;
  const nextLesson = outline.find(
    (lesson) => lesson.lesson_id && (enrolled || lesson.is_free_preview),
  );
  const nextHref = nextLesson?.lesson_id && signedIn
    ? `/courses/${course.id}/lectures/${nextLesson.lesson_id}`
    : `/auth?mode=login&next=${encodeURIComponent(`/courses/${course.id}`)}`;

  function enrollmentAction(bottom = false) {
    if (enrolled) {
      return <Link className="course-public-primary" href={nextHref}>Continue learning</Link>;
    }
    return (
      <CourseEnrollmentRequestButton
        courseId={course.id}
        courseTitle={course.title}
        initialName={learnerName}
        initialPhone={learnerPhone}
        label={bottom ? "Request enrollment" : undefined}
      />
    );
  }

  return (
    <div className="course-public-route">
      {signedIn ? (
        <LearningNavigation name={learnerName || learnerEmail || "Learner"} />
      ) : (
        <PublicCourseHeader returnTo={`/courses/${course.id}`} joinFree />
      )}
      <main className="course-info-page">
        <section className="course-info-hero" aria-labelledby="course-info-title">
          <h1 id="course-info-title">{course.title}</h1>
          <p>{getShortDescription(course.description)}</p>
          <ul className="course-info-benefits" aria-label="Course features">
            <li><span><Video aria-hidden="true" /></span><strong>Video lessons you can watch anytime</strong></li>
            <li><span><Radio aria-hidden="true" /></span><strong>Live classes</strong></li>
            <li><span><ChartNoAxesColumn aria-hidden="true" /></span><strong>Quizzes and assignments to track progress</strong></li>
          </ul>
          <div className="course-info-cta">{enrollmentAction()}</div>
        </section>

        <section className="course-info-outline" aria-labelledby="course-outline-title">
          <header className="course-info-outline-heading">
            <div>
              <h2 id="course-outline-title">Course outline</h2>
              <p>Explore the chapters and lessons in this course.</p>
            </div>
            <span>{chapters.length} {chapters.length === 1 ? "chapter" : "chapters"}<i aria-hidden="true"> · </i>{lessonCount} {lessonCount === 1 ? "lesson" : "lessons"}</span>
          </header>
          {chapters.length > 0 ? (
            <div className="course-info-chapters">
              {chapters.map((chapter, chapterIndex) => (
                <details className="course-info-chapter" key={chapter.id} open={chapterIndex === 0}>
                  <summary>
                    <span className="course-info-chapter-number">{String(chapterIndex + 1).padStart(2, "0")}</span>
                    <span className="course-info-chapter-name">
                      <strong>{chapter.title}</strong>
                    </span>
                    <span className="course-info-chapter-count">{chapter.lessons.length} {chapter.lessons.length === 1 ? "lesson" : "lessons"}</span>
                    <ChevronDown aria-hidden="true" />
                  </summary>
                  <ol>
                    {chapter.lessons.map((lesson, lessonIndex) => {
                      if (!lesson.lesson_id || !lesson.lesson_title) return null;
                      const canOpen = signedIn && (enrolled || lesson.is_free_preview);
                      const href = getLessonHref(course.id, lesson.lesson_id, signedIn);
                      const duration = getDurationLabel(lesson.duration_seconds);
                      const content = (
                        <>
                          <span className="course-info-lesson-number">{String(lessonIndex + 1).padStart(2, "0")}</span>
                          <span className="course-info-lesson-copy">
                            <strong>{lesson.lesson_title}</strong>
                            {duration && <small>{duration}</small>}
                          </span>
                          {lesson.is_free_preview && <span className="course-public-preview-badge">Free preview</span>}
                          {!canOpen && !lesson.is_free_preview && <LockKeyhole className="course-info-lesson-lock" aria-label="Enroll to unlock" />}
                        </>
                      );
                      return (
                        <li key={lesson.lesson_id}>
                          {canOpen || lesson.is_free_preview ? (
                            <Link href={href}>{content}</Link>
                          ) : (
                            <button className="course-info-locked-lesson" type="button" onClick={() => setLockedLesson(lesson)}>
                              {content}
                            </button>
                          )}
                        </li>
                      );
                    })}
                    {chapter.lessons.length === 0 && <li className="course-info-empty-chapter">Lessons coming soon.</li>}
                  </ol>
                </details>
              ))}
            </div>
          ) : (
            <div className="course-info-empty-outline">The course outline is being prepared. Please check back soon.</div>
          )}
        </section>
        <section className="course-info-certificate" aria-labelledby="course-certificate-title">
          <div>
            <h2 id="course-certificate-title">Certificate preview</h2>
            <p>This is a sample design. Learner details are added when a certificate is issued.</p>
          </div>
          <a href={certificateImage} target="_blank" rel="noreferrer" aria-label={`Open ${certificateAlt}`}>
            <Image src={certificateImage} alt={certificateAlt} width={2000} height={1415} unoptimized />
          </a>
        </section>
        <section className="course-info-bottom-enrollment" aria-label="Course price and enrollment">
          <strong>{formatCoursePrice(course.price_inr)}</strong>
          {enrollmentAction(true)}
        </section>
      </main>
      {lockedLesson?.lesson_id && (
        <div className="course-access-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setLockedLesson(null); }}>
          <section className="course-access-dialog" role="dialog" aria-modal="true" aria-labelledby="course-access-title">
            <button ref={accessDialogCloseRef} className="course-access-close" type="button" aria-label="Close" onClick={() => setLockedLesson(null)}>×</button>
            <span className="course-access-icon"><LockKeyhole aria-hidden="true" /></span>
            <span className="eyebrow">YOUR NEXT STEP</span>
            <h2 id="course-access-title">{signedIn ? "Request access to this lecture" : "Create an account or sign in"}</h2>
            <p>{signedIn ? `Request course enrollment to continue to “${lockedLesson.lesson_title}”.` : `Create a free account or sign in to continue to “${lockedLesson.lesson_title}”.`}</p>
            {!signedIn ? (
              <div className="course-access-actions">
                <Link className="course-access-primary" href={`/auth?mode=signup&next=${encodeURIComponent(`/courses/${course.id}/lectures/${lockedLesson.lesson_id}`)}`}>
                  <UserRoundPlus aria-hidden="true" /> Create account
                </Link>
                <Link className="course-access-secondary" href={`/auth?mode=login&next=${encodeURIComponent(`/courses/${course.id}/lectures/${lockedLesson.lesson_id}`)}`}>
                  <LogIn aria-hidden="true" /> Sign in
                </Link>
              </div>
            ) : (
              <div className="course-access-enroll-action">
                {enrollmentAction()}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
