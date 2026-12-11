import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "My certificates | Punjab Skillup" };

export default async function CertificatesPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/auth");
  const requestHeaders = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/+$/, "") ??
    `${requestHeaders.get("x-forwarded-proto")?.split(",")[0] ?? "https"}://${requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000"}`;

  const { data: certificates, error } = await supabase
    .from("course_certificates")
    .select("certificate_id,course_title,issued_at")
    .eq("user_id", user.id)
    .order("issued_at", { ascending: false });

  return (
    <section className="certificates-page">
      <header className="certificates-heading">
        <p className="eyebrow">YOUR ACHIEVEMENTS</p>
        <h1>My certificates</h1>
        <p>Your certificate ID can be checked on the public verification page.</p>
      </header>
      {error ? (
        <p role="alert">We couldn’t load your certificates. Please refresh and try again.</p>
      ) : certificates?.length ? (
        <div className="certificates-list">
          {certificates.map((certificate) => (
            <article className="certificate-item" key={certificate.certificate_id}>
              <div className="certificate-item-info">
                <span className="certificate-item-label">CERTIFICATE</span>
                <h2>{certificate.course_title}</h2>
                <p>ID: <strong>{certificate.certificate_id}</strong></p>
                <p>Issued {new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" }).format(new Date(certificate.issued_at))}</p>
              <Link className="certificate-item-link" href={`/verify?certificateId=${certificate.certificate_id}`}>View certificate <span aria-hidden="true">↗</span></Link>
              </div>
              <a className="certificate-qr" href={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(`${origin}/verify?certificateId=${certificate.certificate_id}`)}`} target="_blank" rel="noreferrer" aria-label={`Open QR code for ${certificate.course_title}`}>
                {/* QR opens the result for this specific certificate. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=8&data=${encodeURIComponent(`${origin}/verify?certificateId=${certificate.certificate_id}`)}`} width="132" height="132" alt={`QR code to verify certificate ${certificate.certificate_id}`} />
                <span>Certificate QR</span>
              </a>
            </article>
          ))}
        </div>
      ) : (
        <div className="certificates-empty">
          <h2>No certificates yet</h2>
          <p>Certificates issued by Punjab Skillup will appear here.</p>
          <Link href="/explore">Explore courses</Link>
        </div>
      )}
    </section>
  );
}
