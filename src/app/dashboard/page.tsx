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

function formatClassTime(value: string, timeZone: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(value));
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

  const dataError = courseResults.find(
    ({ courseResult, outlineResult, liveClassesResult }) =>
      courseResult.error || outlineResult.error || liveClassesResult.error,
  );
  if (dataError) {
    console.error(
      "Could not load learner course timelines.",
      dataError.courseResult.error?.message,
      dataError.outlineResult.error?.message,
      dataError.liveClassesResult.error?.message,
    );
    return <DashboardError />;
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
        liveClasses: liveClassesResult.data ?? [],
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
  return (
    <>
      <LearningNavigation name={name} />
      <main className="learning-page dashboard-page">
        <div className="dashboard-content">
          <section className="dashboard-intro">
            <div>
              <span className="eyebrow">MY LEARNING</span>
              <h1>Your learning timeline</h1>
              <p>Pick up where you left off or explore your course schedule.</p>
            </div>
            <Link className="primary-action" href="/explore">
              Explore courses
            </Link>
          </section>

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
            <section className="dashboard-library" aria-labelledby="timeline-heading">
              <div className="section-title-row">
                <div>
                  <span className="eyebrow">YOUR COURSES</span>
                  <h2 id="timeline-heading">Course timelines</h2>
                </div>
              </div>
              <div className="learner-course-timelines">
                {courses.map((course) => {
                  const lessons = course.lessons.filter(
                    (lesson) => lesson.lesson_id && lesson.lesson_title,
                  );
                  const upcomingClasses = course.liveClasses
                    .filter((liveClass) => liveClass.is_upcoming)
                    .sort(
                      (a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at),
                    );
                  const classHistory = course.liveClasses
                    .filter((liveClass) => !liveClass.is_upcoming)
                    .sort(
                      (a, b) => Date.parse(b.starts_at) - Date.parse(a.starts_at),
                    );
                  const liveClasses = [...upcomingClasses, ...classHistory];
                  return (
                    <article className="learner-course-timeline" key={course.id}>
                      <header>
                        <div>
                          <span className="eyebrow">COURSE</span>
                          <h3>{course.title}</h3>
                          <p>
                            {lessons.length} {lessons.length === 1 ? "lesson" : "lessons"}
                          </p>
                        </div>
                        <Link href={`/courses/${course.slug}`}>Open course</Link>
                      </header>

                      <section aria-label={`${course.title} lessons`}>
                        <h4>Lessons</h4>
                        {lessons.length > 0 ? (
                          <ol className="learner-timeline-list">
                            {lessons.map((lesson) => (
                              <li key={lesson.lesson_id}>
                                <span className="learner-timeline-marker" aria-hidden="true" />
                                <div>
                                  <span>{lesson.chapter_title}</span>
                                  <Link
                                    href={`/courses/${course.id}/lectures/${lesson.lesson_id}`}
                                  >
                                    {lesson.lesson_title}
                                  </Link>
                                </div>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          <p className="learner-timeline-empty">
                            Published lessons will appear here.
                          </p>
                        )}
                      </section>

                      <section aria-label={`${course.title} live class history`}>
                        <h4>Live classes</h4>
                        {liveClasses.length > 0 ? (
                          <ol className="learner-timeline-list learner-class-list">
                            {liveClasses.map((liveClass) => {
                              return (
                                <li key={liveClass.id}>
                                  <span className="learner-timeline-marker" aria-hidden="true" />
                                  <div>
                                    <span>
                                      {liveClass.status === "cancelled"
                                        ? "Cancelled"
                                        : liveClass.is_upcoming
                                          ? "Upcoming"
                                          : "Past scheduled class"}
                                    </span>
                                    <strong>{liveClass.title}</strong>
                                    <time dateTime={liveClass.starts_at}>
                                      {formatClassTime(
                                        liveClass.starts_at,
                                        liveClass.time_zone,
                                      )}
                                      {" – "}
                                      {formatClassTime(
                                        liveClass.ends_at,
                                        liveClass.time_zone,
                                      )}
                                    </time>
                                    {liveClass.description && (
                                      <p>{liveClass.description}</p>
                                    )}
                                    {liveClass.is_upcoming && liveClass.meet_url && (
                                      <a
                                        href={liveClass.meet_url}
                                        rel="noreferrer"
                                        target="_blank"
                                      >
                                        Join Meet
                                      </a>
                                    )}
                                  </div>
                                </li>
                              );
                            })}
                          </ol>
                        ) : (
                          <p className="learner-timeline-empty">
                            Scheduled classes and their history will appear here.
                          </p>
                        )}
                      </section>
                    </article>
                  );
                })}
              </div>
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
