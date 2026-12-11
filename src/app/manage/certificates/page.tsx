import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { ManagePage } from "@/components/manage-page";
import { CopyCertificateLink } from "@/components/copy-certificate-link";
import { requireAdmin } from "@/lib/auth/require-admin";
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
  const [paymentsResult, certificatesResult] = await Promise.all([
    admin.from("course_payments").select("user_id,course_id,paid_at")
      .eq("status", "paid").order("paid_at", { ascending: false }),
    admin.from("course_certificates").select("certificate_id,user_id,course_id,student_name,course_title,issued_at,certificate_file_path,certificate_file_name")
      .order("issued_at", { ascending: false }),
  ]);

  if (paymentsResult.error || certificatesResult.error) {
    return <ManagePage><p className="manage-message" role="alert">Certificate records are unavailable. Apply the certificate migration and try again.</p></ManagePage>;
  }

  const certificates = certificatesResult.data ?? [];
  const issuedPairs = new Set(certificates.map((item) => `${item.user_id}:${item.course_id}`));
  const paidPurchases = new Map<string, { userId: string; courseId: string; paidAt: string | null }>();
  for (const payment of paymentsResult.data ?? []) {
    const key = `${payment.user_id}:${payment.course_id}`;
    if (!issuedPairs.has(key) && !paidPurchases.has(key)) {
      paidPurchases.set(key, { userId: payment.user_id, courseId: payment.course_id, paidAt: payment.paid_at });
    }
  }

  const pending = [...paidPurchases.values()];
  const userIds = [...new Set([
    ...pending.map((item) => item.userId),
    ...certificates.map((item) => item.user_id),
  ])];
  const courseIds = [...new Set([
    ...pending.map((item) => item.courseId),
    ...certificates.map((item) => item.course_id),
  ])];
  const [profilesResult, coursesResult, authUsersResult, requestHeaders] = await Promise.all([
    userIds.length ? admin.from("profiles").select("id,full_name").in("id", userIds) : Promise.resolve({ data: [], error: null }),
    courseIds.length ? admin.from("courses").select("id,title").in("id", courseIds) : Promise.resolve({ data: [], error: null }),
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    headers(),
  ]);
  if (coursesResult.error) {
    console.error("Admin certificate course list lookup failed.", coursesResult.error.message);
    return <ManagePage><p className="manage-message" role="alert">The admin panel cannot read course names. Apply the latest certificate permission migration and refresh.</p></ManagePage>;
  }
  const names = new Map((profilesResult.data ?? []).map((item) => [item.id, item.full_name?.trim() || ""]));
  const courseNames = new Map((coursesResult.data ?? []).map((item) => [item.id, item.title]));
  const authUsers = new Map((authUsersResult.data?.users ?? []).map((item) => [item.id, item]));
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ??
    `${requestHeaders.get("x-forwarded-proto")?.split(",")[0] ?? "https"}://${requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000"}`;
  const verificationUrl = (certificateId: string) =>
    `${origin}/verify?certificateId=${encodeURIComponent(certificateId)}`;
  const activeCertificateId = params.issued ?? params.uploaded;
  const issuedCertificate = certificates.find((item) => item.certificate_id === activeCertificateId);

  const messages: Record<string, string> = {
    invalid: "Choose a valid paid purchase.",
    "not-paid": "Certificates can only be issued for a confirmed paid purchase.",
    "missing-name": "We couldn’t read a full name from this learner’s profile or sign-in account. Check the selected student and try again.",
    "course-lookup-error": "The admin account could not read the course record. Apply the latest certificate permission migration, then try again.",
    "course-not-found": "The course linked to this paid purchase could not be found. Refresh the page and select the purchase again.",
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
        <p>Issue certificates for confirmed course purchases. Each one gets a unique ID and QR code that opens its certificate and verification result.</p>
        <Link className="manage-secondary-link" href="/manage/courses">Manage courses</Link>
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
              <span>Paid student and course</span>
              <select name="purchase" required>
                <option value="">Select a paid purchase</option>
                {pending.map((item) => {
                  const authUser = authUsers.get(item.userId);
                  const name = names.get(item.userId) ||
                    (typeof authUser?.user_metadata?.full_name === "string" ? authUser.user_metadata.full_name : "Learner");
                  const email = authUser?.email ? ` · ${authUser.email}` : "";
                  const paidDate = item.paidAt ? ` · ${new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(item.paidAt))}` : "";
                  return <option key={`${item.userId}:${item.courseId}`} value={`${item.userId}:${item.courseId}`}>{name}{email} — {courseNames.get(item.courseId) ?? "Course"}{paidDate}</option>;
                })}
              </select>
            </label>
            <button className="manage-primary-button" type="submit">Issue certificate</button>
          </form>
        ) : (
          <p className="manage-muted">There are no paid purchases waiting for certificates.</p>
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
