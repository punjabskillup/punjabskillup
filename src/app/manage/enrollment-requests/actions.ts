"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { consumeAdminRateLimit } from "@/lib/admin/rate-limit";
import { requireAdmin } from "@/lib/auth/require-admin";

const requestIdSchema = z.string().uuid();
const emailSchema = z.string().trim().email().max(254).transform((email) => email.toLowerCase());

export async function resolveEnrollmentRequestAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const requestId = requestIdSchema.safeParse(formData.get("request_id"));
  const email = emailSchema.safeParse(formData.get("learner_email"));
  if (!requestId.success || !email.success) {
    redirect("/manage/enrollment-requests?error=invalid");
  }

  if (!(await consumeAdminRateLimit(supabase, "admin-actions"))) {
    redirect("/manage/enrollment-requests?error=rate-limit");
  }

  const { data: outcome, error } = await supabase.rpc(
    "resolve_course_enrollment_request",
    { p_request_id: requestId.data, p_email: email.data },
  );
  if (error) {
    console.error("Could not resolve course enrollment request.", error.message);
    redirect("/manage/enrollment-requests?error=unavailable");
  }

  if (outcome === "invalid_email") redirect("/manage/enrollment-requests?error=invalid");
  if (outcome === "request_not_found") redirect("/manage/enrollment-requests?error=not-found");
  if (outcome === "already_enrolled") redirect("/manage/enrollment-requests?notice=already-enrolled");
  if (outcome !== "enrolled" && outcome !== "approved") {
    redirect("/manage/enrollment-requests?error=unavailable");
  }

  revalidatePath("/manage/enrollment-requests");
  revalidatePath("/instructor");
  revalidatePath("/dashboard");
  revalidatePath("/courses/[id]", "page");
  redirect(`/manage/enrollment-requests?notice=${outcome}`);
}
