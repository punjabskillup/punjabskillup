import type { Metadata } from "next";
import { ManagePage } from "@/components/manage-page";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Teaching applications | PunjabSkillUp",
  robots: { index: false, follow: false },
};

export default async function ManageTeachingApplicationsPage() {
  await requireAdmin();
  const admin = createAdminClient();
  const { data: applications, error } = await admin
    .from("instructor_applications")
    .select("id,full_name,email,phone,city,is_graduate,is_student,college_name,subjects,experience,statement,status,created_at")
    .order("created_at", { ascending: false })
    .limit(250);

  if (error) {
    console.error("Admin teaching application list load failed.", error.message);
    return (
      <ManagePage>
        <header className="manage-heading">
          <span className="manage-eyebrow">ADMINISTRATION</span>
          <h1>Teaching applications</h1>
        </header>
        <p className="manage-message" role="alert">
          Teaching applications are unavailable. Check that the instructor application migrations have been applied, then refresh.
        </p>
      </ManagePage>
    );
  }

  return (
    <ManagePage>
      <header className="manage-heading">
        <span className="manage-eyebrow">ADMINISTRATION</span>
        <h1>Teaching applications</h1>
        <p>Review the details people submitted to teach on PunjabSkillUp.</p>
      </header>

      {applications?.length ? (
        <div className="manage-table-wrap">
          <table className="manage-table teaching-application-admin-table">
            <thead>
              <tr>
                <th scope="col">Applicant</th>
                <th scope="col">Education</th>
                <th scope="col">Teaching fit</th>
                <th scope="col">Status</th>
                <th scope="col">Submitted</th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => {
                const education = application.is_graduate === true
                  ? `Graduated${application.college_name ? ` · ${application.college_name}` : ""}`
                  : application.is_graduate === false
                    ? application.is_student
                      ? `Student${application.college_name ? ` · ${application.college_name}` : ""}`
                      : "Not graduated · not currently a student"
                    : "Not provided";

                return (
                  <tr key={application.id}>
                    <th scope="row">
                      <span>{application.full_name || "Name not provided"}</span>
                      {application.email && <a className="manage-table-subtext" href={`mailto:${application.email}`}>{application.email}</a>}
                      {application.phone && <a className="manage-table-subtext" href={`tel:${application.phone}`}>{application.phone}</a>}
                      {application.city && <small className="manage-table-subtext">{application.city}</small>}
                    </th>
                    <td>{education}</td>
                    <td className="teaching-application-fit">
                      <strong>{application.subjects}</strong>
                      <p><b>Experience:</b> {application.experience}</p>
                      <p><b>Why teach:</b> {application.statement}</p>
                    </td>
                    <td>
                      <span className={`manage-status${application.status === "approved" ? " is-published" : ""}`}>
                        {application.status === "pending" ? "Needs review" : application.status === "approved" ? "Approved" : "Rejected"}
                      </span>
                    </td>
                    <td>
                      {new Intl.DateTimeFormat("en-IN", {
                        dateStyle: "medium",
                        timeZone: "Asia/Kolkata",
                      }).format(new Date(application.created_at))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="manage-message">No teaching applications have been submitted yet.</p>
      )}
    </ManagePage>
  );
}
