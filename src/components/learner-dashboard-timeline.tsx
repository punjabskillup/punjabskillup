"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";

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
  title: string;
  liveClasses: LiveClass[];
};

type TimelineClass = LiveClass & { courseTitle: string };

function getLocalDateKey(value: Date) {
  const year = value.getFullYear();
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getWeekDateKeys(todayKey: string) {
  const firstDay = new Date(`${todayKey}T12:00:00`);
  firstDay.setDate(firstDay.getDate() - 6);
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(firstDay);
    date.setDate(firstDay.getDate() + index);
    return getLocalDateKey(date);
  });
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

function formatDate(value: Date, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-IN", options).format(value);
}

function formatHour(hour: number) {
  const displayHour = hour % 12 || 12;
  return `${displayHour} ${hour < 12 ? "AM" : "PM"}`;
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

export function LearnerDashboardTimeline({
  courses,
  scheduleUnavailable = false,
}: {
  courses: LearnerTimelineCourse[];
  scheduleUnavailable?: boolean;
}) {
  const todayKey = useSyncExternalStore(
    subscribeToTodayChange,
    getTodaySnapshot,
    getServerTodaySnapshot,
  );
  const todaySectionRef = useRef<HTMLElement | null>(null);
  const allClasses: TimelineClass[] = courses.flatMap((course) =>
    course.liveClasses.map((liveClass) => ({
      ...liveClass,
      courseTitle: course.title,
    })),
  );
  const dayKeys: (string | null)[] = todayKey
    ? getWeekDateKeys(todayKey)
    : [null];

  useEffect(() => {
    if (todayKey) {
      todaySectionRef.current?.scrollIntoView({
        behavior: "auto",
        block: "start",
      });
    }
  }, [todayKey]);

  return (
    <section className="learner-weekly-timeline" aria-label="Weekly class timeline">
      {scheduleUnavailable && (
        <p className="dashboard-timeline-warning" role="alert">
          Class schedules could not be loaded. The timeline is still available.
        </p>
      )}
      {dayKeys.map((dayKey) => {
        const isCurrentDay = dayKey !== null && dayKey === todayKey;
        const day = dayKey ? new Date(`${dayKey}T12:00:00`) : null;
        const dayClasses = dayKey
          ? allClasses
              .filter(
                (liveClass) =>
                  getLocalDateKey(new Date(liveClass.starts_at)) === dayKey,
              )
              .sort(
                (a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at),
              )
          : [];
        const hours = [
          ...new Set([
            ...Array.from({ length: 15 }, (_, index) => index + 6),
            ...dayClasses.map((liveClass) =>
              new Date(liveClass.starts_at).getHours(),
            ),
          ]),
        ].sort((a, b) => a - b);
        const dayId = dayKey ?? "loading";

        return (
          <section
            aria-labelledby={`timeline-day-${dayId}`}
            className={`learner-weekly-day${isCurrentDay ? " is-current-day" : ""}`}
            key={dayId}
            ref={isCurrentDay ? todaySectionRef : undefined}
          >
            <header className="learner-day-heading">
              <div>
                <span className="eyebrow">
                  {isCurrentDay ? "TODAY" : "CLASS TIMELINE"}
                </span>
                <h2 id={`timeline-day-${dayId}`}>
                  {day
                    ? formatDate(day, { weekday: "long" })
                    : "Today"}
                </h2>
              </div>
              <time dateTime={dayKey ?? undefined}>
                {day
                  ? formatDate(day, {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })
                  : "Loading date"}
              </time>
            </header>

            {isCurrentDay && dayClasses.length === 0 && (
              <div className="learner-day-empty">
                <strong>No classes scheduled today</strong>
              </div>
            )}

            <div className="learner-day-timeline">
              {hours.map((hour) => {
                const hourClasses = dayClasses.filter(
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
        );
      })}
    </section>
  );
}
