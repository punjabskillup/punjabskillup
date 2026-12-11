import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { CertificateDownloadButton } from "@/components/certificate-download-button";

export const metadata: Metadata = {
  title: "Verify your certificate | Punjab Skillup",
  description: "Check whether a Punjab Skillup certificate is authentic.",
  robots: { index: false, follow: false },
};

export default async function VerifyCertificatePage({
  searchParams,
}: {
  searchParams: Promise<{ certificateId?: string }>;
}) {
  const params = await searchParams;
  const submittedId = params.certificateId?.trim().toUpperCase() ?? "";
  const requestHeaders = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ??
    `${requestHeaders.get("x-forwarded-proto")?.split(",")[0] ?? "https"}://${requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000"}`;
  let certificate: {
    certificate_id: string;
    student_name: string;
    course_title: string;
    issued_at: string;
    certificate_file_name: string | null;
    certificate_file_type: string | null;
  } | null = null;
  const searched = Boolean(params.certificateId);

  if (searched && /^PSU-[0-9]{4}-[A-F0-9]{8}$/.test(submittedId)) {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("course_certificates")
      .select("certificate_id,student_name,course_title,issued_at,certificate_file_name,certificate_file_type")
      .eq("certificate_id", submittedId)
      .maybeSingle();
    if (error) throw new Error("Certificate verification is temporarily unavailable.");
    certificate = data;
  }

  const issueDate = certificate
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "long", timeZone: "Asia/Kolkata" }).format(new Date(certificate.issued_at))
    : "";
  const currentVerificationUrl = certificate
    ? `${origin}/verify?certificateId=${encodeURIComponent(certificate.certificate_id)}`
    : "";
  const qrUrl = certificate
    ? `https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(currentVerificationUrl)}`
    : "";

  return (
    <main className="certificate-entry-page">
      <header className="certificate-entry-nav">
        <Link className="certificate-entry-brand" href="/" aria-label="Punjab Skillup home">Punjab<span>Skill</span>Up</Link>
        <Link className="certificate-entry-explore" href="/explore">Explore courses <span aria-hidden="true">→</span></Link>
      </header>
      {certificate ? (
        <section className="certificate-verified-content">
          <div className="certificate-result-actions">
            <Link href="/verify">← Verify Another Certificate</Link>
            {certificate.certificate_file_name ? (
              <a className="certificate-download-button" href={`/api/certificates/${certificate.certificate_id}/file?download=1`}>Download</a>
            ) : <CertificateDownloadButton />}
          </div>
          {certificate.certificate_file_name && certificate.certificate_file_type ? (
            <div className="certificate-uploaded-preview">
              {certificate.certificate_file_type === "application/pdf" ? (
                <iframe title={`Uploaded certificate for ${certificate.student_name}`} src={`/api/certificates/${certificate.certificate_id}/file`} />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/certificates/${certificate.certificate_id}/file`} alt={`Certificate for ${certificate.student_name}`} />
              )}
            </div>
          ) : (
            <article className="certificate-artwork" aria-label="Certificate preview">
              <div className="certificate-artwork-inner">
                <div className="certificate-artwork-heading">
                  <Image src="/punjabskillup_logo.png" width={76} height={76} alt="Punjab Skillup logo" />
                  <span>PUNJAB SKILLUP</span>
                </div>
                <p className="certificate-artwork-kicker">CERTIFICATE OF ACHIEVEMENT</p>
                <h1>Certificate</h1>
                <p className="certificate-artwork-intro">This certificate is proudly presented to</p>
                <p className="certificate-artwork-student">{certificate.student_name}</p>
                <p className="certificate-artwork-intro">for their achievement in</p>
                <p className="certificate-artwork-course">{certificate.course_title}</p>
                <div className="certificate-artwork-footer">
                  <div><span>ISSUE DATE</span><strong>{issueDate}</strong></div>
                  <div className="certificate-artwork-qr">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={qrUrl} width="112" height="112" alt="QR code linking to this certificate verification result" />
                    <span>SCAN TO VERIFY</span>
                  </div>
                  <div><span>CERTIFICATE ID</span><strong>{certificate.certificate_id}</strong></div>
                </div>
              </div>
            </article>
          )}
          <section className="certificate-result-card is-valid" aria-live="polite">
            <p className="certificate-result-status"><span aria-hidden="true">✓</span> This certificate is valid</p>
            <dl><dt>Certificate ID</dt><dd>{certificate.certificate_id}</dd></dl>
          </section>
        </section>
      ) : (
        <section className="certificate-entry-content" aria-labelledby="verify-title">
          <p className="certificate-entry-eyebrow">PUNJAB SKILLUP</p>
          <h1 id="verify-title">Verify your certificate</h1>
          <p className="certificate-entry-subtitle">Enter your unique certificate ID to verify</p>
          <form className="certificate-entry-form" method="get" action="/verify">
            <label className="visually-hidden" htmlFor="certificate-id">Certificate ID</label>
            <input autoCapitalize="characters" autoComplete="off" id="certificate-id" maxLength={17} name="certificateId" placeholder="Enter certificate ID" required defaultValue={submittedId} />
            <button type="submit">Verify Certificate</button>
          </form>
          <p className="certificate-entry-hint">The certificate ID is printed at the bottom of the certificate.</p>
          {searched && <p className="certificate-result is-invalid" role="status">No certificate was found with that ID. Check the ID and try again.</p>}
        </section>
      )}
    </main>
  );
}
