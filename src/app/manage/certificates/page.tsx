import type { Metadata } from "next";
import { ManagePage } from "@/components/manage-page";
import { CopyCertificateLink } from "@/components/copy-certificate-link";
import { requireAdmin } from "@/lib/auth/require-admin";
import { getSiteUrl } from "@/lib/site-url";
import { createAdminClient } from "@/lib/supabase/admin";
import { issueCertificateAction, uploadCertificateFileAction } from "./actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Manage certificates | Punjab Skillup",
  robots: { index: false, follow: false },
};

type SearchParams = { error?: string; issued?: string; uploaded?: string };

export default async function ManageCertificatesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireAdmin();
  const admin = createAdminClient();
  const params = await searchParams;
  const [enrollmentsResult, certificatesResult] = await Promise.all([
    admin.from("enrollments").select("user_id,course_id,created_at")
      .order("created_at", { ascending: false }),
    admin.from("course_certificates").select("certificate_id,user_id,course_id,student_name,course_title,issued_at,certificate_file_path,certificate_file_name")
      .order("issued_at", { ascending: false }),
  ]);

  if (enrollmentsResult.error) {
    console.error("Admin certificate enrollment list failed.", enrollmentsResult.error.message);
    return <ManagePage><p className="manage-message" role="alert">The admin service cannot read course enrollments. Apply the latest certificate enrollment access migration, then refresh this page.</p></ManagePage>;
  }
  if (certificatesResult.error) {
    console.error("Admin certificate records query failed.", certificatesResult.error.message);
    return <ManagePage><p className="manage-message" role="alert">Certificate records are unavailable. Apply the latest certificate schema repair migration, then refresh this page.</p></ManagePage>;
  }

  const certificates = certificatesResult.data ?? [];
  const issuedPairs = new Set(certificates.map((item) => `${item.user_id}:${item.course_id}`));
  const enrolledLearners = new Map<string, { userId: string; courseId: string; enrolledAt: string | null }>();
  for (const enrollment of enrollmentsResult.data ?? []) {
    const key = `${enrollment.user_id}:${enrollment.course_id}`;
    if (!issuedPairs.has(key) && !enrolledLearners.has(key)) {
      enrolledLearners.set(key, { userId: enrollment.user_id, courseId: enrollment.course_id, enrolledAt: enrollment.created_at });
    }
  }

  const pending = [...enrolledLearners.values()];
  const userIds = [...new Set([
    ...pending.map((item) => item.userId),
    ...certificates.map((item) => item.user_id),
  ])];
  const courseIds = [...new Set([
    ...pending.map((item) => item.courseId),
    ...certificates.map((item) => item.course_id),
  ])];
  const [profilesResult, coursesResult, authUsersResult] = await Promise.all([
    userIds.length ? admin.from("profiles").select("id,full_name").in("id", userIds) : Promise.resolve({ data: [], error: null }),
    courseIds.length ? admin.from("courses").select("id,title").in("id", courseIds) : Promise.resolve({ data: [], error: null }),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
  ]);
  if (coursesResult.error) {
    console.error("Admin certificate course list lookup failed.", coursesResult.error.message);
    return <ManagePage><p className="manage-message" role="alert">The admin panel cannot read course names. Apply the latest certificate permission migration and refresh.</p></ManagePage>;
  }
  const names = new Map((profilesResult.data ?? []).map((item) => [item.id, item.full_name?.trim() || ""]));
  const courseNames = new Map((coursesResult.data ?? []).map((item) => [item.id, item.title]));
  const authUsers = new Map((authUsersResult.data?.users ?? []).map((item) => [item.id, item]));
  const origin = getSiteUrl();
  const verificationUrl = (certificateId: string) =>
    `${origin}/verify?certificateId=${encodeURIComponent(certificateId)}`;
  const activeCertificateId = params.issued ?? params.uploaded;
  const issuedCertificate = certificates.find((item) => item.certificate_id === activeCertificateId);

  const messages: Record<string, string> = {
    invalid: "Choose a valid learner and course.",
    "not-enrolled": "Certificates can only be issued for a learner enrolled in that course.",
    "missing-name": "We couldn’t read a full name from this learner’s profile or sign-in account. Check the selected student and try again.",
    "course-lookup-error": "The admin account could not read the course record. Apply the latest certificate permission migration, then try again.",
    "course-not-found": "The selected course could not be found. Refresh the page and select the enrollment again.",
    "already-issued": "A certificate has already been issued for this learner and course.",
    save: "We couldn’t issue the certificate. Please try again.",
    "invalid-file": "Upload a PDF, PNG, or JPG file up to 8 MB.",
    upload: "The certificate file couldn’t be uploaded. Please try again.",
  };

  return (
    <ManagePage>
      <header className="manage-heading">
        <span className="manage-eyebrow">ADMINISTRATION</span>
        <h1>Certificates</h1>
        <p>Issue certificates for enrolled learners. Each one gets a unique ID and QR code that opens its certificate and verification result.</p>
      </header>

      {params.error && messages[params.error] && <p className="manage-message" role="alert">{messages[params.error]}</p>}
      {params.uploaded && <p className="manage-message" role="status">Certificate file uploaded for {params.uploaded}.</p>}

      {issuedCertificate && (
        <section className="manage-issued-certificate" aria-live="polite">
          <div>
            <span className="manage-eyebrow">CERTIFICATE ISSUED</span>
            <h2>{issuedCertificate.student_name}</h2>
            <p>{issuedCertificate.course_title}</p>
            <strong>{issuedCertificate.certificate_id}</strong>
            <p>Certificate link: <a href={verificationUrl(issuedCertificate.certificate_id)}>{verificationUrl(issuedCertificate.certificate_id)}</a></p>
            <CopyCertificateLink url={verificationUrl(issuedCertificate.certificate_id)} />
            <p>Add this ID and QR to your certificate artwork, then upload the finished file below.</p>
            <a className="manage-secondary-link" href={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(verificationUrl(issuedCertificate.certificate_id))}`} target="_blank" rel="noreferrer">Open QR code</a>
            <form action={uploadCertificateFileAction} className="certificate-upload-form">
              <input type="hidden" name="certificate_id" value={issuedCertificate.certificate_id} />
              <label>
                <span className="manage-muted">Upload finished certificate (PDF, PNG, JPG; up to 8 MB)</span>
                <input accept="application/pdf,image/png,image/jpeg" name="certificate_file" required type="file" />
              </label>
              <button className="manage-primary-button" type="submit">{issuedCertificate.certificate_file_name ? "Replace uploaded certificate" : "Upload finished certificate"}</button>
            </form>
          </div>
          {/* QR opens this certificate's verification result. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(verificationUrl(issuedCertificate.certificate_id))}`} width="180" height="180" alt="QR code opening this certificate's verification result" />
        </section>
      )}

      <section className="manage-certificate-issue">
        <h2>Issue a certificate</h2>
        {pending.length ? (
          <form action={issueCertificateAction} className="manage-form">
            <label className="manage-field">
              <span>Enrolled student and course</span>
              <select name="purchase" required>
                <option value="">Select an enrollment</option>
                {pending.map((item) => {
                  const authUser = authUsers.get(item.userId);
                  const name = names.get(item.userId) ||
                    (typeof authUser?.user_metadata?.full_name === "string" ? authUser.user_metadata.full_name : "Learner");
                  const email = authUser?.email ? ` · ${authUser.email}` : "";
                  const enrolledDate = item.enrolledAt ? ` · ${new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(item.enrolledAt))}` : "";
                  return <option key={`${item.userId}:${item.courseId}`} value={`${item.userId}:${item.courseId}`}>{name}{email} — {courseNames.get(item.courseId) ?? "Course"}{enrolledDate}</option>;
                })}
              </select>
            </label>
            <button className="manage-primary-button" type="submit">Issue certificate</button>
          </form>
        ) : (
          <p className="manage-muted">There are no enrollments waiting for certificates.</p>
        )}
      </section>

      <section className="manage-certificate-list">
        <h2>Issued certificates</h2>
        {certificates.length ? (
          <div className="manage-table-wrap">
            <table className="manage-table">
              <thead><tr><th>Student</th><th>Course</th><th>Certificate ID</th><th>QR code</th><th>Certificate file</th></tr></thead>
              <tbody>{certificates.map((certificate) => (
                <tr key={certificate.certificate_id}>
                  <th scope="row">{certificate.student_name}</th>
                  <td>{certificate.course_title}</td>
                  <td>{certificate.certificate_id}</td>
                  <td><a className="manage-table-link" href={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(verificationUrl(certificate.certificate_id))}`} target="_blank" rel="noreferrer">Open QR</a></td>
                  <td>
                    <form action={uploadCertificateFileAction} className="certificate-upload-form">
                      <input type="hidden" name="certificate_id" value={certificate.certificate_id} />
                      <label>
                        <span className="visually-hidden">Upload finished certificate file for {certificate.student_name}</span>
                        <input accept="application/pdf,image/png,image/jpeg" name="certificate_file" required type="file" />
                      </label>
                      <button className="manage-table-link" type="submit">{certificate.certificate_file_name ? "Replace file" : "Upload file"}</button>
                      {certificate.certificate_file_name && <small>{certificate.certificate_file_name}</small>}
                    </form>
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <div className="manage-empty"><h2>No certificates issued</h2><p>Issued certificates will be listed here.</p></div>}
      </section>
    </ManagePage>
  );
}
