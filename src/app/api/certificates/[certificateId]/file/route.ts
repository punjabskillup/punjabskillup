import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

const certificateIdPattern = /^PSU-[0-9]{4}-[A-F0-9]{8}$/i;
const allowedContentTypes = new Set(["application/pdf", "image/png", "image/jpeg"]);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ certificateId: string }> },
) {
  const { certificateId } = await params;
  if (!certificateIdPattern.test(certificateId)) {
    return NextResponse.json({ error: "Certificate not found." }, { status: 404 });
  }

  const admin = createAdminClient();
  const { data: certificate, error: lookupError } = await admin
    .from("course_certificates")
    .select("certificate_file_path,certificate_file_name,certificate_file_type")
    .eq("certificate_id", certificateId.toUpperCase())
    .maybeSingle();
  if (lookupError) {
    return NextResponse.json({ error: "Certificate file is unavailable." }, { status: 503 });
  }
  if (!certificate?.certificate_file_path || !certificate.certificate_file_type || !allowedContentTypes.has(certificate.certificate_file_type)) {
    return NextResponse.json({ error: "Certificate file not found." }, { status: 404 });
  }

  const { data: file, error: fileError } = await admin.storage
    .from("course-certificate-files")
    .download(certificate.certificate_file_path);
  if (fileError || !file) {
    return NextResponse.json({ error: "Certificate file is unavailable." }, { status: 503 });
  }

  const download = request.nextUrl.searchParams.get("download") === "1";
  const fileName = certificate.certificate_file_name?.replace(/[^a-zA-Z0-9._ -]/g, "_") || `${certificateId}.pdf`;
  return new Response(file, {
    headers: {
      "Content-Type": certificate.certificate_file_type,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${fileName}"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
