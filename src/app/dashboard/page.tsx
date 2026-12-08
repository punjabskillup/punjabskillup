import { redirect } from "next/navigation";
import Link from "next/link";
import { LearningNavigation } from "@/components/learning-navigation";
import {
  LearnerDashboardTimeline,
  type LearnerTimelineCourse,
} from "@/components/learner-dashboard-timeline";
import { createClient } from "@/lib/supabase/server";
import { getHighestRole } from "@/lib/auth/role-priority";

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

  const courses: LearnerTimelineCourse[] = courseResults.flatMap(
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

          <LearnerDashboardTimeline courses={courses} />

          {courses.length === 0 && (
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
