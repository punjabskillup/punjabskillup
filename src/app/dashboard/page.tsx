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

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError) {
    console.error(
      "Could not load learner profile for the dashboard greeting.",
      profileError.message,
    );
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
      const [courseResult, liveClassesResult] = await Promise.all([
        supabase.rpc("get_published_course_detail", {
          p_identifier: course_id,
        }),
        supabase.rpc("get_published_course_live_classes", {
          p_course_id: course_id,
        }),
      ]);
      return { courseResult, liveClassesResult };
    }),
  );

  const courseDataError = courseResults.find(({ courseResult }) => courseResult.error);
  if (courseDataError) {
    console.error(
      "Could not load learner course data.",
      courseDataError.courseResult.error?.message,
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
    ({ courseResult, liveClassesResult }) => {
      const course = courseResult.data?.[0];
      if (!course) return [];
      return [{
        id: course.id,
        title: course.title,
        liveClasses: liveClassesResult.error ? [] : liveClassesResult.data ?? [],
      }];
    },
  );
  const profileName =
    typeof profile?.full_name === "string" ? profile.full_name.trim() : "";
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
        <div className="dashboard-content learner-timeline-content">
          <LearnerDashboardTimeline
            courses={courses}
            scheduleUnavailable={liveClassErrors.length > 0}
          />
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
