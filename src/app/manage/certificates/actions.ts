"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

const uuidSchema = z.string().uuid();
const certificateIdSchema = z.string().regex(/^PSU-[0-9]{4}-[A-F0-9]{8}$/i);
const certificateFileTypes = new Set(["application/pdf", "image/png", "image/jpeg"]);
const maxCertificateFileBytes = 8 * 1024 * 1024;

export async function issueCertificateAction(formData: FormData) {
  await requireAdmin();
  const purchase = z.string().regex(/^[0-9a-f-]{36}:[0-9a-f-]{36}$/i).safeParse(formData.get("purchase"));
  const [userIdValue, courseIdValue] = purchase.success ? purchase.data.split(":") : ["", ""];
  const userId = uuidSchema.safeParse(userIdValue);
  const courseId = uuidSchema.safeParse(courseIdValue);
  if (!userId.success || !courseId.success) {
    redirect("/manage/certificates?error=invalid");
  }

  const admin = createAdminClient();
  const { data: paidPurchase, error: paymentError } = await admin
    .from("course_payments")
    .select("id")
    .eq("user_id", userId.data)
    .eq("course_id", courseId.data)
    .eq("status", "paid")
    .limit(1)
    .maybeSingle();

  if (paymentError || !paidPurchase) {
    redirect("/manage/certificates?error=not-paid");
  }

  const [profileResult, courseResult, authResult] = await Promise.all([
    admin.from("profiles").select("full_name").eq("id", userId.data).maybeSingle(),
    admin.from("courses").select("title").eq("id", courseId.data).maybeSingle(),
    admin.auth.admin.getUserById(userId.data),
  ]);
  if (profileResult.error) {
    console.error("Certificate learner profile lookup failed.", profileResult.error.message);
  }
  if (courseResult.error) {
    console.error("Certificate course lookup failed.", courseResult.error.message);
  }
  if (authResult.error) {
    console.error("Certificate learner account lookup failed.", authResult.error.message);
  }
  const metadataName = authResult.data.user?.user_metadata?.full_name ?? authResult.data.user?.user_metadata?.name;
  const studentName =
    profileResult.data?.full_name?.trim() ||
    (typeof metadataName === "string" ? metadataName.trim() : "");

  if (!studentName) {
    redirect("/manage/certificates?error=missing-name");
  }
  if (courseResult.error) {
    redirect("/manage/certificates?error=course-lookup-error");
  }
  if (!courseResult.data?.title) {
    redirect("/manage/certificates?error=course-not-found");
  }

  const certificateId = `PSU-${new Date().getUTCFullYear()}-${crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase()}`;
  const { error: insertError } = await admin.from("course_certificates").insert({
    certificate_id: certificateId,
    user_id: userId.data,
    course_id: courseId.data,
    student_name: studentName,
    course_title: courseResult.data.title,
  });

  if (insertError) {
    redirect(insertError.code === "23505"
      ? "/manage/certificates?error=already-issued"
      : "/manage/certificates?error=save");
  }

  redirect(`/manage/certificates?issued=${encodeURIComponent(certificateId)}`);
}

export async function uploadCertificateFileAction(formData: FormData) {
  await requireAdmin();
  const certificateId = certificateIdSchema.safeParse(formData.get("certificate_id"));
  const file = formData.get("certificate_file");
  if (!certificateId.success || !(file instanceof File) || file.size === 0 || file.size > maxCertificateFileBytes || !certificateFileTypes.has(file.type)) {
    redirect("/manage/certificates?error=invalid-file");
  }

  const admin = createAdminClient();
  const { data: certificate, error: certificateError } = await admin
    .from("course_certificates")
    .select("certificate_id,certificate_file_path")
    .eq("certificate_id", certificateId.data)
    .maybeSingle();
  if (certificateError || !certificate) redirect("/manage/certificates?error=save");

  const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
  const filePath = `${certificate.certificate_id}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await admin.storage
    .from("course-certificate-files")
    .upload(filePath, file, { contentType: file.type, upsert: false });
  if (uploadError) {
    console.error("Certificate document upload failed.", uploadError.message);
    redirect("/manage/certificates?error=upload");
  }

  const { error: updateError } = await admin
    .from("course_certificates")
    .update({
      certificate_file_path: filePath,
      certificate_file_name: file.name.slice(0, 180),
      certificate_file_type: file.type,
    })
    .eq("certificate_id", certificate.certificate_id);

  if (updateError) {
    await admin.storage.from("course-certificate-files").remove([filePath]);
    console.error("Certificate document record update failed.", updateError.message);
    redirect("/manage/certificates?error=save");
  }

  if (certificate.certificate_file_path) {
    const { error: oldFileError } = await admin.storage
      .from("course-certificate-files")
      .remove([certificate.certificate_file_path]);
    if (oldFileError) console.error("Old certificate document cleanup failed.", oldFileError.message);
  }

  revalidatePath("/manage/certificates");
  revalidatePath("/certificates");
  redirect(`/manage/certificates?uploaded=${encodeURIComponent(certificate.certificate_id)}`);
}
