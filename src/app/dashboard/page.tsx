import { redirect } from "next/navigation";
import Link from "next/link";
import { LearningNavigation } from "@/components/learning-navigation";
import { createClient } from "@/lib/supabase/server";
import { getHighestRole } from "@/lib/auth/role-priority";

type DashboardCourse = {
  id: string;
  slug: string;
  title: string;
  lessons: {
    chapter_title: string;
    lesson_id: string | null;
    lesson_title: string | null;
    lesson_type: string | null;
  }[];
  liveClasses: {
    id: string;
    title: string;
    description: string;
    starts_at: string;
    ends_at: string;
    time_zone: string;
    status: "scheduled" | "cancelled";
    meet_url: string | null;
    is_upcoming: boolean;
  }[];
};

type TimelineClass = DashboardCourse["liveClasses"][number] & {
  courseTitle: string;
};

function formatClassTime(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    timeStyle: "short",
    timeZone,
  }).format(new Date(value));
}

function formatClassDate(value: string, timeZone: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat("en-IN", { ...options, timeZone }).format(
    new Date(value),
  );
}

function ClassTimelineCard({
  liveClass,
  isHistory,
}: {
  liveClass: TimelineClass;
  isHistory: boolean;
}) {
  return (
    <li className={`learner-class-event${isHistory ? " is-history" : ""}`}>
      <div className="learner-class-date" aria-hidden="true">
        <span>{formatClassDate(liveClass.starts_at, liveClass.time_zone, { weekday: "short" })}</span>
        <strong>{formatClassDate(liveClass.starts_at, liveClass.time_zone, { day: "numeric" })}</strong>
        <span>{formatClassDate(liveClass.starts_at, liveClass.time_zone, { month: "short" })}</span>
      </div>
      <span className="learner-class-marker" aria-hidden="true" />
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
        <h3>{liveClass.title}</h3>
        <time dateTime={liveClass.starts_at}>
          {formatClassTime(liveClass.starts_at, liveClass.time_zone)}
          {" – "}
          {formatClassTime(liveClass.ends_at, liveClass.time_zone)}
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
    </li>
  );
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: roles, error: roleError } = await supabase.rpc("get_my_roles");
  if (roleError || !Array.isArray(roles)) {
    console.error("Could not load roles for dashboard redirect.", roleError);
    return (
      <main className="lms-role-access-message" role="alert">
        <h1>We couldn’t verify your account access</h1>
        <p>Please refresh this page or try again later.</p>
        <Link href="/auth">Return to sign in</Link>
      </main>
    );
  }

  const highestRole = getHighestRole(roles);
  if (highestRole === "admin") {
    redirect("/manage/courses");
  }
  if (highestRole === "instructor") {
    redirect("/instructor");
  }
  if (highestRole !== "student") {
    return (
      <main className="lms-role-access-message" role="alert">
        <h1>No learning role is assigned</h1>
        <p>Please contact support so your account access can be reviewed.</p>
      </main>
    );
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name,contact_phone")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile?.contact_phone?.trim()) {
    redirect("/user-info");
  }

  const { data: enrollments, error: enrollmentError } = await supabase
    .from("enrollments")
    .select("course_id")
    .eq("user_id", user.id);

  if (enrollmentError) {
    console.error("Could not load learner enrollments.", enrollmentError.message);
    return <DashboardError />;
  }

  const courseResults = await Promise.all(
    (enrollments ?? []).map(async ({ course_id }) => {
      const [courseResult, outlineResult, liveClassesResult] = await Promise.all([
        supabase.rpc("get_published_course_detail", {
          p_identifier: course_id,
        }),
        supabase.rpc("get_published_course_outline", {
          p_course_id: course_id,
        }),
        supabase.rpc("get_published_course_live_classes", {
          p_course_id: course_id,
        }),
      ]);
      return { courseResult, outlineResult, liveClassesResult };
    }),
  );

  const courseDataError = courseResults.find(
    ({ courseResult, outlineResult }) =>
      courseResult.error || outlineResult.error,
  );
  if (courseDataError) {
    console.error(
      "Could not load learner course lessons.",
      courseDataError.courseResult.error?.message,
      courseDataError.outlineResult.error?.message,
    );
    return <DashboardError />;
  }

  const liveClassErrors = courseResults.filter(
    ({ liveClassesResult }) => liveClassesResult.error,
  );
  if (liveClassErrors.length > 0) {
    console.error(
      "Could not load learner live-class timelines. Check that the latest live-class timeline migration is applied.",
      liveClassErrors.map(({ liveClassesResult }) => liveClassesResult.error?.message),
    );
  }

  const courses: DashboardCourse[] = courseResults.flatMap(
    ({ courseResult, outlineResult, liveClassesResult }) => {
      const course = courseResult.data?.[0];
      if (!course) return [];
      return [{
        id: course.id,
        slug: course.slug,
        title: course.title,
        lessons: outlineResult.data ?? [],
        liveClasses: liveClassesResult.error ? [] : liveClassesResult.data ?? [],
      }];
    },
  );
  const profileName =
    typeof profile.full_name === "string" ? profile.full_name.trim() : "";
  const metadataName =
    user.user_metadata.full_name ?? user.user_metadata.name;
  const name =
    profileName ||
    (typeof metadataName === "string" ? metadataName.trim() : "") ||
    "Learner";
  const upcomingClasses: TimelineClass[] = courses
    .flatMap((course) =>
      course.liveClasses
        .filter((liveClass) => liveClass.is_upcoming)
        .map((liveClass) => ({ ...liveClass, courseTitle: course.title })),
    )
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const classHistory: TimelineClass[] = courses
    .flatMap((course) =>
      course.liveClasses
        .filter((liveClass) => !liveClass.is_upcoming)
        .map((liveClass) => ({ ...liveClass, courseTitle: course.title })),
    )
    .sort((a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at));

  return (
    <>
      <LearningNavigation name={name} />
      <main className="learning-page dashboard-page">
        <div className="dashboard-content">
          <section className="dashboard-intro">
            <div>
              <span className="eyebrow">MY LEARNING</span>
              <h1>My learning</h1>
              <p>Your course lessons and scheduled classes, all in one place.</p>
            </div>
            <Link className="primary-action" href="/explore">
              Explore courses
            </Link>
          </section>

          {liveClassErrors.length > 0 && (
            <p className="dashboard-timeline-warning" role="alert">
              Your lessons are available, but live-class schedules could not be
              loaded. The site may need its latest database update.
            </p>
          )}

          {courses.length === 0 ? (
            <section className="dashboard-empty">
              <h2>Your timeline starts here</h2>
              <p>
                Enroll in a course to see its lessons and live class schedule
                here. You can also browse course timelines before enrolling.
              </p>
              <Link className="primary-action" href="/explore">
                Browse courses
              </Link>
            </section>
          ) : (
            <section className="dashboard-library learner-dashboard-feed" aria-labelledby="timeline-heading">
              <span className="eyebrow">ALL YOUR COURSES</span>
              <h2 id="timeline-heading">Your timeline</h2>

              <section className="learner-feed-section" aria-labelledby="upcoming-heading">
                <h3 id="upcoming-heading">Upcoming classes</h3>
                {upcomingClasses.length > 0 ? (
                  <ol className="learner-class-timeline">
                    {upcomingClasses.map((liveClass) => (
                      <ClassTimelineCard
                        isHistory={false}
                        key={liveClass.id}
                        liveClass={liveClass}
                      />
                    ))}
                  </ol>
                ) : (
                  <p className="learner-feed-empty">No upcoming classes scheduled.</p>
                )}
              </section>

              <section className="learner-feed-section" aria-labelledby="lessons-heading">
                <h3 id="lessons-heading">Course lessons</h3>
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
              </section>

              <section className="learner-feed-section" aria-labelledby="history-heading">
                <h3 id="history-heading">Past class history</h3>
                {classHistory.length > 0 ? (
                  <ol className="learner-class-timeline">
                    {classHistory.map((liveClass) => (
                      <ClassTimelineCard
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
          )}
        </div>
      </main>
    </>
  );
}

function DashboardError() {
  return (
    <main className="lms-role-access-message" role="alert">
      <h1>We couldn’t load your learning timeline</h1>
      <p>Please refresh this page or try again later.</p>
      <Link href="/dashboard">Try again</Link>
    </main>
  );
}
