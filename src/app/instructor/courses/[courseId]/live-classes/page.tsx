import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { LiveClassManager } from "@/components/live-class-manager";
import { hasGoogleCalendarConnection } from "@/lib/google/calendar";
import { requireCourseAccess } from "@/lib/courses/access";

type LiveClassesPageProps = {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<{ calendar?: string; reason?: string }>;
};

export default async function LiveClassesPage({
  params,
  searchParams,
}: LiveClassesPageProps) {
  await connection();
  const [{ courseId }, query] = await Promise.all([params, searchParams]);
  const access = await requireCourseAccess(courseId, [
    "owner",
    "instructor",
    "admin",
  ]);
  if (!access.access) redirect("/instructor");

  const [
    { data: course, error: courseError },
    { data: classes, error: classError },
  ] = await Promise.all([
    access.access.supabase
      .from("courses")
      .select("id,title")
      .eq("id", courseId)
      .maybeSingle(),
    access.access.supabase
      .from("live_classes")
      .select(
        "id,title,description,starts_at,ends_at,time_zone,meet_url,google_calendar_email,status,created_by",
      )
      .eq("course_id", courseId)
      .order("starts_at", { ascending: true }),
  ]);

  if (courseError || classError) {
    console.error(
      "Live class management page data load failed.",
      courseError?.message,
      classError?.message,
    );
    return (
      <main className="learning-page">
        <section className="live-class-manager-error" role="alert">
          We couldn&apos;t load live classes. Please refresh the page.
        </section>
      </main>
    );
  }
  if (!course) notFound();

  let googleEmail: string | null = null;
  let connectionError = "";
  try {
    googleEmail = await hasGoogleCalendarConnection(access.access.userId);
  } catch (error) {
    console.error("Google Calendar connection status could not be loaded.", error);
    connectionError = "Google Calendar connection status is unavailable. Contact an administrator.";
  }

  return (
    <main className="learning-page">
      <LiveClassManager
        courseId={courseId}
        classes={classes ?? []}
        googleEmail={googleEmail}
        userId={access.access.userId}
        calendarResult={query.calendar}
        calendarReason={query.reason}
        connectionError={connectionError}
      />
    </main>
  );
}
