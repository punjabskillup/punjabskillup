"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";

type LiveClass = {
  id: string;
  title: string;
  description: string;
  starts_at: string;
  ends_at: string;
  time_zone: string;
  status: "scheduled" | "cancelled";
  meet_url: string | null;
  is_upcoming: boolean;
};

export type LearnerTimelineCourse = {
  id: string;
  slug: string;
  title: string;
  lessons: {
    chapter_title: string;
    lesson_id: string | null;
    lesson_title: string | null;
    lesson_type: string | null;
  }[];
  liveClasses: LiveClass[];
};

type TimelineClass = LiveClass & { courseTitle: string };

function getLocalDateKey(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function subscribeToTodayChange(notify: () => void) {
  const interval = window.setInterval(notify, 60_000);
  return () => window.clearInterval(interval);
}

function getTodaySnapshot() {
  return getLocalDateKey(new Date());
}

function getServerTodaySnapshot() {
  return null;
}

function formatLocalTime(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatLocalDate(value: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-IN", options).format(new Date(value));
}

function formatHour(hour: number) {
  const displayHour = hour % 12 || 12;
  return `${displayHour} ${hour < 12 ? "AM" : "PM"}`;
}

function getEventDateKey(liveClass: LiveClass) {
  return getLocalDateKey(new Date(liveClass.starts_at));
}

function ClassCard({
  liveClass,
  isHistory,
}: {
  liveClass: TimelineClass;
  isHistory: boolean;
}) {
  return (
    <article className="learner-class-card">
      <header>
        <span className="learner-class-course">{liveClass.courseTitle}</span>
        <span className={`learner-class-badge${isHistory ? " is-history" : ""}`}>
          {liveClass.status === "cancelled"
            ? "Cancelled"
            : isHistory
              ? "Past class"
              : "Live class"}
        </span>
      </header>
      <h4>{liveClass.title}</h4>
      <time dateTime={liveClass.starts_at}>
        {formatLocalTime(liveClass.starts_at)}
        {" – "}
        {formatLocalTime(liveClass.ends_at)}
      </time>
      {liveClass.description && <p>{liveClass.description}</p>}
      {!isHistory && liveClass.meet_url && (
        <a
          className="learner-class-join"
          href={liveClass.meet_url}
          rel="noreferrer"
          target="_blank"
        >
          Join class
        </a>
      )}
    </article>
  );
}

function ClassTimelineRow({
  liveClass,
  isHistory,
}: {
  liveClass: TimelineClass;
  isHistory: boolean;
}) {
  return (
    <li className={`learner-class-event${isHistory ? " is-history" : ""}`}>
      <div className="learner-class-date" aria-hidden="true">
        <span>{formatLocalDate(liveClass.starts_at, { weekday: "short" })}</span>
        <strong>{formatLocalDate(liveClass.starts_at, { day: "numeric" })}</strong>
        <span>{formatLocalDate(liveClass.starts_at, { month: "short" })}</span>
      </div>
      <span className="learner-class-marker" aria-hidden="true" />
      <ClassCard isHistory={isHistory} liveClass={liveClass} />
    </li>
  );
}

export function LearnerDashboardTimeline({
  courses,
}: {
  courses: LearnerTimelineCourse[];
}) {
  const todayKey = useSyncExternalStore(
    subscribeToTodayChange,
    getTodaySnapshot,
    getServerTodaySnapshot,
  );
  const today = todayKey ? new Date(`${todayKey}T12:00:00`) : null;
  const allClasses: TimelineClass[] = courses.flatMap((course) =>
    course.liveClasses.map((liveClass) => ({
      ...liveClass,
      courseTitle: course.title,
    })),
  );
  const todaysClasses = todayKey
    ? allClasses.filter((liveClass) => getEventDateKey(liveClass) === todayKey)
    : [];
  const isToday = (liveClass: TimelineClass) =>
    todayKey !== null && getEventDateKey(liveClass) === todayKey;
  const upcomingClasses = allClasses
    .filter((liveClass) => liveClass.is_upcoming && !isToday(liveClass))
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const classHistory = allClasses
    .filter((liveClass) => !liveClass.is_upcoming && !isToday(liveClass))
    .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));
  const nextClass = allClasses
    .filter((liveClass) => liveClass.is_upcoming)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))[0];
  const hours = [
    ...new Set([
      ...Array.from({ length: 15 }, (_, index) => index + 6),
      ...todaysClasses.map((liveClass) => new Date(liveClass.starts_at).getHours()),
    ]),
  ].sort((a, b) => a - b);

  return (
    <section
      className="dashboard-library learner-dashboard-feed"
      aria-labelledby="timeline-heading"
    >
      <span className="eyebrow">ALL YOUR COURSES</span>
      <h2 id="timeline-heading">Your timeline</h2>

      <section className="learner-feed-section" aria-labelledby="today-heading">
        <header className="learner-day-heading">
          <div>
            <span className="eyebrow">DAILY TIMELINE</span>
            <h3 id="today-heading">Today</h3>
          </div>
          <time dateTime={today ? getLocalDateKey(today) : undefined}>
            {today
              ? formatLocalDate(today.toISOString(), {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })
              : "Loading date"}
          </time>
        </header>

        {todayKey && todaysClasses.length === 0 && (
          <div className="learner-day-empty">
            <strong>No classes today</strong>
            <span>
              {nextClass
                ? `Next class: ${nextClass.title}, ${formatLocalDate(nextClass.starts_at, {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                  })} at ${formatLocalTime(nextClass.starts_at)}`
                : "Your schedule is clear."}
            </span>
          </div>
        )}

        <div className="learner-day-timeline">
          {hours.map((hour) => {
            const hourClasses = todaysClasses.filter(
              (liveClass) => new Date(liveClass.starts_at).getHours() === hour,
            );
            return (
              <div className="learner-day-time-slot" key={hour}>
                <time>{formatHour(hour)}</time>
                <span className="learner-day-marker" aria-hidden="true" />
                <div>
                  {hourClasses.map((liveClass) => (
                    <ClassCard
                      isHistory={!liveClass.is_upcoming}
                      key={liveClass.id}
                      liveClass={liveClass}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="learner-feed-section" aria-labelledby="upcoming-heading">
        <h3 id="upcoming-heading">Upcoming classes</h3>
        {upcomingClasses.length > 0 ? (
          <ol className="learner-class-timeline">
            {upcomingClasses.map((liveClass) => (
              <ClassTimelineRow
                isHistory={false}
                key={liveClass.id}
                liveClass={liveClass}
              />
            ))}
          </ol>
        ) : (
          <p className="learner-feed-empty">No other upcoming classes scheduled.</p>
        )}
      </section>

      <section className="learner-feed-section" aria-labelledby="lessons-heading">
        <h3 id="lessons-heading">Course lessons</h3>
        {courses.length > 0 ? (
          <div className="learner-course-paths">
            {courses.map((course) => {
              const lessons = course.lessons.filter(
                (lesson) => lesson.lesson_id && lesson.lesson_title,
              );
              return (
                <article className="learner-course-path" key={course.id}>
                  <header>
                    <Link href={`/courses/${course.slug}`}>{course.title}</Link>
                    <span>
                      {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}
                    </span>
                  </header>
                  {lessons.length > 0 ? (
                    <ol>
                      {lessons.map((lesson) => (
                        <li key={lesson.lesson_id}>
                          <span>{lesson.chapter_title}</span>
                          <Link
                            href={`/courses/${course.id}/lectures/${lesson.lesson_id}`}
                          >
                            {lesson.lesson_title}
                          </Link>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="learner-feed-empty">
                      Published lessons will appear here.
                    </p>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <p className="learner-feed-empty">
            Enroll in a course to see its lessons in your timeline.
          </p>
        )}
      </section>

      <section className="learner-feed-section" aria-labelledby="history-heading">
        <h3 id="history-heading">Past class history</h3>
        {classHistory.length > 0 ? (
          <ol className="learner-class-timeline">
            {classHistory.map((liveClass) => (
              <ClassTimelineRow
                isHistory
                key={liveClass.id}
                liveClass={liveClass}
              />
            ))}
          </ol>
        ) : (
          <p className="learner-feed-empty">Past scheduled classes will appear here.</p>
        )}
      </section>
    </section>
  );
}
