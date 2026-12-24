import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  InstructorWorkspace,
  type InstructorCourse,
  type InstructorEnrollmentRequest,
} from "@/components/instructor-workspace";
import { Navbar } from "@/components/navbar";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Instructor workspace | PunjabSkillUp",
  robots: { index: false, follow: false },
};

export default function InstructorPage() {
  return (
    <main className="learning-page">
      <Navbar />
      <Suspense
        fallback={
          <section className="instructor-content" aria-live="polite">
            <p>Loading instructor tools...</p>
          </section>
        }
      >
        <InstructorContent />
      </Suspense>
    </main>
  );
}

async function InstructorContent() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) redirect("/auth?mode=login");

  const [
    { data: isAdmin, error: adminError },
    { data: hasInstructorRole, error: roleError },
    { data: isLegacyCourseEditor, error: editorError },
    { data: memberships, error: membershipError },
  ] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.rpc("has_role", { p_role: "instructor" }),
    supabase.rpc("is_course_editor"),
    supabase
      .from("course_members")
      .select("course_id,role")
      .eq("user_id", user.id),
  ]);

  if (adminError || roleError || editorError || membershipError) {
    console.error(
      "Instructor workspace access check failed.",
      adminError?.message,
      roleError?.message,
      editorError?.message,
      membershipError?.message,
    );
    return (
      <section className="instructor-content">
        <div className="database-notice" role="alert">
          <strong>We couldn&apos;t verify your course access.</strong>
          <p>Check that the identity and course migrations have been applied, then try again.</p>
        </div>
      </section>
    );
  }

  const canCreateCourse = Boolean(isAdmin || hasInstructorRole || isLegacyCourseEditor);
  const courseRoles = new Map(
    (memberships ?? []).map((membership) => [membership.course_id, membership.role]),
  );
  const courseIds = [...courseRoles.keys()];

  if (!canCreateCourse && courseIds.length === 0) {
    return (
      <section className="instructor-content">
        <div className="database-notice" role="status">
          <strong>No instructor courses are assigned to this account.</strong>
          <p>Contact support if you believe you should have access to the instructor workspace.</p>
        </div>
      </section>
    );
  }

  let courses: InstructorCourse[] = [];
  if (isAdmin || courseIds.length > 0) {
    let query = supabase
      .from("courses")
      .select("id,title,price_inr,is_published,workflow_status,created_at")
      .order("created_at", { ascending: false });
    if (!isAdmin) query = query.in("id", courseIds);
    const { data, error } = await query;
    if (error) {
      console.error("Instructor course list load failed.", error.message);
      return (
        <section className="instructor-content">
          <div className="database-notice" role="alert">
            <strong>We couldn&apos;t load your courses.</strong>
            <p>Check that the course migrations have been applied, then try again.</p>
          </div>
        </section>
      );
    }

    courses = (data ?? []).map((course) => {
      const membershipRole = courseRoles.get(course.id);
      const role: InstructorCourse["role"] =
        isAdmin
          ? "admin"
          : membershipRole === "owner" ||
              membershipRole === "instructor" ||
              membershipRole === "assistant"
            ? membershipRole
            : "assistant";
      return {
        id: course.id,
        title: course.title,
        price_inr: course.price_inr,
        is_published: course.is_published,
        workflow_status: course.workflow_status,
        role,
      };
    });
  }

  let enrollmentRequests: InstructorEnrollmentRequest[] = [];
  let enrollmentRequestsUnavailable = false;
  if (isAdmin || courseIds.length > 0) {
    let requestQuery = supabase
      .from("course_enrollment_requests")
      .select("id,course_id,learner_name,phone,status,created_at")
      .order("created_at", { ascending: false })
      .limit(100);
    if (!isAdmin) requestQuery = requestQuery.in("course_id", courseIds);
    const { data: requestRows, error: requestError } = await requestQuery;
    if (requestError) {
      console.error("Instructor enrollment request list load failed.", requestError.message);
      enrollmentRequestsUnavailable = true;
    } else {
      const courseTitles = new Map(courses.map((course) => [course.id, course.title]));
      enrollmentRequests = (requestRows ?? []).map((request) => ({
        id: request.id,
        course_id: request.course_id,
        course_title: courseTitles.get(request.course_id) ?? "Course",
        learner_name: request.learner_name,
        phone: request.phone,
        status: request.status,
        created_at: request.created_at,
      }));
    }
  }

  const canUploadNotes = courses.some((course) => course.role !== "assistant");

  return (
    <section className="instructor-content">
      <div className="instructor-heading">
        <span className="eyebrow">INSTRUCTOR SPACE</span>
        <h1>My courses</h1>
        <p>Build and manage course content with your assigned team permissions.</p>
      </div>
      <InstructorWorkspace
        courses={courses}
        enrollmentRequests={enrollmentRequests}
        enrollmentRequestsUnavailable={enrollmentRequestsUnavailable}
        canCreateCourse={canCreateCourse}
        canUploadNotes={canUploadNotes}
      />
    </section>
  );
}
