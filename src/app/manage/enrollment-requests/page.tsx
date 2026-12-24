import type { Metadata } from "next";
import Link from "next/link";
import { ManagePage } from "@/components/manage-page";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { resolveEnrollmentRequestAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Enrollment requests | PunjabSkillUp",
  robots: { index: false, follow: false },
};

type SearchParams = { error?: string; notice?: string };

export default async function ManageEnrollmentRequestsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const params = await searchParams;
  const admin = createAdminClient();
  const { data: requests, error } = await admin
    .from("course_enrollment_requests")
    .select("id,course_id,learner_name,phone,status,learner_email,created_at")
    .order("created_at", { ascending: false })
    .limit(250);

  if (error) {
    console.error("Admin enrollment request list load failed.", error.message);
    return (
      <ManagePage>
        <header className="manage-heading">
          <span className="manage-eyebrow">ADMINISTRATION</span>
          <h1>Enrollment requests</h1>
        </header>
        <p className="manage-message" role="alert">
          Enrollment requests are unavailable. Apply the course enrollment request migration, then refresh.
        </p>
      </ManagePage>
    );
  }

  const courseIds = [...new Set((requests ?? []).map((request) => request.course_id))];
  const { data: courses, error: coursesError } = courseIds.length
    ? await admin.from("courses").select("id,title").in("id", courseIds)
    : { data: [], error: null };
  if (coursesError) {
    console.error("Admin enrollment request course lookup failed.", coursesError.message);
  }
  const courseTitles = new Map((courses ?? []).map((course) => [course.id, course.title]));

  const errorMessages: Record<string, string> = {
    invalid: "Enter a valid email address.",
    "not-found": "That request could not be found. Refresh and try again.",
    "rate-limit": "Too many updates. Wait a minute, then try again.",
    unavailable: "We couldn’t update this request. Please try again.",
  };
  const noticeMessages: Record<string, string> = {
    enrolled: "The account was found and enrolled in the requested course.",
    approved: "Email saved. The learner will be enrolled automatically when they create an account with that email.",
    "already-enrolled": "This request has already been enrolled.",
  };

  return (
    <ManagePage>
      <header className="manage-heading">
        <span className="manage-eyebrow">ADMINISTRATION</span>
        <h1>Enrollment requests</h1>
        <p>Review learner contact details, then match an account email to grant course access.</p>
        <Link className="manage-secondary-link" href="/manage/courses">Manage courses</Link>
      </header>

      {params.error && errorMessages[params.error] && (
        <p className="manage-message" role="alert">{errorMessages[params.error]}</p>
      )}
      {params.notice && noticeMessages[params.notice] && (
        <p className="manage-message is-success" role="status">{noticeMessages[params.notice]}</p>
      )}

      {requests?.length ? (
        <div className="manage-table-wrap">
          <table className="manage-table enrollment-request-admin-table">
            <thead>
              <tr>
                <th scope="col">Learner</th>
                <th scope="col">Course</th>
                <th scope="col">Request status</th>
                <th scope="col">Account email</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <th scope="row">
                    <span>{request.learner_name}</span>
                    <a className="manage-table-subtext" href={`tel:${request.phone}`}>{request.phone}</a>
                    <small className="manage-table-subtext">
                      {new Intl.DateTimeFormat("en-IN", {
                        dateStyle: "medium",
                        timeZone: "Asia/Kolkata",
                      }).format(new Date(request.created_at))}
                    </small>
                  </th>
                  <td>{courseTitles.get(request.course_id) ?? "Course"}</td>
                  <td>
                    <span className={`manage-status${request.status === "enrolled" ? " is-published" : ""}`}>
                      {request.status === "pending"
                        ? "Needs review"
                        : request.status === "approved"
                          ? "Approved · awaiting account"
                          : "Enrolled"}
                    </span>
                  </td>
                  <td>
                    {request.status === "enrolled" ? (
                      <span>{request.learner_email}</span>
                    ) : (
                      <form action={resolveEnrollmentRequestAction} className="enrollment-request-admin-form">
                        <input type="hidden" name="request_id" value={request.id} />
                        <label className="visually-hidden" htmlFor={`learner-email-${request.id}`}>
                          Account email for {request.learner_name}
                        </label>
                        <input
                          id={`learner-email-${request.id}`}
                          name="learner_email"
                          type="email"
                          autoComplete="email"
                          placeholder="learner@example.com"
                          defaultValue={request.learner_email ?? ""}
                          required
                        />
                        <button className="manage-table-link" type="submit">
                          {request.status === "approved" ? "Update email" : "Add email & enroll"}
                        </button>
                      </form>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="manage-empty">
          <h2>No enrollment requests yet</h2>
          <p>New course requests will appear here with the learner’s name and phone number.</p>
        </div>
      )}
    </ManagePage>
  );
}
