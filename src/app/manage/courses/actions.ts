"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { consumeAdminRateLimit } from "@/lib/admin/rate-limit";
import {
  InvalidThumbnailError,
  processThumbnail,
} from "@/lib/admin/thumbnail";
import { MAX_STORED_THUMBNAIL_BYTES } from "@/lib/admin/thumbnail-constants";
import { requireCourseAccess } from "@/lib/courses/access";
import { requireAdmin } from "@/lib/auth/require-admin";
import { revalidateCourseViews } from "@/lib/courses/revalidate";

const courseIdSchema = z.string().uuid();
const courseFieldsSchema = z.object({
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000),
  durationLabel: z.string().trim().max(100),
  medium: z.string().trim().max(60),
  batchStartDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  priceInr: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(0).max(1_000_000_000)),
  isPublished: z.boolean(),
});

const uploadSchema = z.object({
  courseId: courseIdSchema,
  file: z.instanceof(File).refine(
    (file) => file.size > 0 && file.size <= MAX_STORED_THUMBNAIL_BYTES,
  ),
});

type ThumbnailActionResult = {
  success: boolean;
  message: string;
  thumbnailPath?: string;
  previewUrl?: string | null;
};

function getString(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function parseCourseForm(formData: FormData) {
  return courseFieldsSchema.safeParse({
    title: getString(formData, "title"),
    description: getString(formData, "description"),
    durationLabel: getString(formData, "duration_label"),
    medium: getString(formData, "medium"),
    batchStartDate: getString(formData, "batch_start_date"),
    priceInr: getString(formData, "price_inr"),
    isPublished: formData.get("is_published") === "on",
  });
}

function makeSlug(title: string) {
  const base =
    title
      .normalize("NFKD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 72) || "course";
  return `${base}-${crypto.randomUUID().slice(0, 8)}`;
}

function isOwnedThumbnailPath(courseId: string, path: string) {
  return (
    path.startsWith(`courses/${courseId}/`) &&
    !path.split("/").some((segment) => segment === "." || segment === "..")
  );
}

async function canPerformAdminAction(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
) {
  return consumeAdminRateLimit(supabase, "admin-actions");
}

function courseSaveErrorCode(error: { code?: string; message?: string } | null, hasData: boolean) {
  if (error?.message?.includes("Complete course details, thumbnail, price, and three published lessons")) {
    return "readiness";
  }
  if (error?.code === "PGRST204" || error?.code === "42703" || error?.code === "PGRST202") {
    return "migration";
  }
  if (error?.code === "42501") return "permission";
  if (error?.code === "23514" || error?.code === "22007" || error?.code === "22P02") {
    return "invalid";
  }
  if (!hasData) return "permission";
  return "save";
}

export async function createCourseAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  if (!(await canPerformAdminAction(supabase))) {
    redirect("/manage/courses/new?error=unavailable");
  }

  const parsed = parseCourseForm(formData);
  if (!parsed.success) {
    redirect("/manage/courses/new?error=invalid");
  }

  const { data, error } = await supabase
    .from("courses")
    .insert({
      slug: makeSlug(parsed.data.title),
      title: parsed.data.title,
      description: parsed.data.description,
      duration_label: parsed.data.durationLabel || null,
      medium: parsed.data.medium || null,
      batch_start_date: parsed.data.batchStartDate || null,
      thumbnail_url: null,
      price_inr: parsed.data.priceInr,
      is_published: parsed.data.isPublished,
    })
    .select("id")
    .single();

  if (error || !data) {
    console.error("Admin course creation failed.", error?.message);
    redirect(`/manage/courses/new?error=${courseSaveErrorCode(error, Boolean(data))}`);
  }

  revalidateCourseViews(data.id);
  redirect(`/manage/courses/${data.id}`);
}

export async function updateCourseAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const courseId = courseIdSchema.safeParse(getString(formData, "course_id"));
  if (!courseId.success) {
    redirect("/manage/courses?error=invalid");
  }

  if (!(await canPerformAdminAction(supabase))) {
    redirect(`/manage/courses/${courseId.data}?error=unavailable`);
  }

  const parsed = parseCourseForm(formData);
  if (!parsed.success) {
    redirect(`/manage/courses/${courseId.data}?error=invalid`);
  }

  const { data: currentCourse, error: currentCourseError } = await supabase
    .from("courses")
    .select("thumbnail_path,slug")
    .eq("id", courseId.data)
    .maybeSingle();

  if (currentCourseError || !currentCourse) {
    console.error(
      "Admin course thumbnail lookup failed.",
      currentCourseError?.message,
    );
    redirect(`/manage/courses/${courseId.data}?error=save`);
  }
  if (currentCourse.thumbnail_path && !isOwnedThumbnailPath(courseId.data, currentCourse.thumbnail_path)) {
    redirect(`/manage/courses/${courseId.data}?error=invalid`);
  }

  const { data, error } = await supabase
    .from("courses")
    .update({
      title: parsed.data.title,
      description: parsed.data.description,
      duration_label: parsed.data.durationLabel || null,
      medium: parsed.data.medium || null,
      batch_start_date: parsed.data.batchStartDate || null,
      thumbnail_url: null,
      price_inr: parsed.data.priceInr,
      is_published: parsed.data.isPublished,
    })
    .eq("id", courseId.data)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Admin course update failed.", error?.message);
    redirect(`/manage/courses/${courseId.data}?error=${courseSaveErrorCode(error, Boolean(data))}`);
  }

  revalidateCourseViews(courseId.data, currentCourse.slug);
  redirect(`/manage/courses/${courseId.data}?saved=1`);
}

export async function deleteCourseAction(formData: FormData) {
  const { supabase } = await requireAdmin();
  const courseId = courseIdSchema.safeParse(getString(formData, "course_id"));
  if (!courseId.success) {
    redirect("/manage/courses?error=invalid");
  }

  if (!(await canPerformAdminAction(supabase))) {
    redirect(`/manage/courses/${courseId.data}?error=unavailable`);
  }

  const { data: course, error: lookupError } = await supabase
    .from("courses")
    .select("thumbnail_path,slug")
    .eq("id", courseId.data)
    .maybeSingle();

  if (lookupError || !course) {
    console.error("Admin course deletion lookup failed.", lookupError?.message);
    redirect(`/manage/courses/${courseId.data}?error=delete`);
  }

  const { data, error } = await supabase
    .from("courses")
    .delete()
    .eq("id", courseId.data)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    console.error("Admin course deletion failed.", error?.message);
    redirect(`/manage/courses/${courseId.data}?error=delete`);
  }

  let cleanupFailed = false;
  if (course.thumbnail_path) {
    if (!isOwnedThumbnailPath(courseId.data, course.thumbnail_path)) {
      cleanupFailed = true;
    } else {
      const { error: storageError } = await supabase.storage
        .from("course-thumbnails")
        .remove([course.thumbnail_path]);
      if (storageError) {
        console.error("Admin course thumbnail cleanup failed.", storageError.message);
        cleanupFailed = true;
      }
    }
  }

  revalidateCourseViews(courseId.data, course.slug);
  redirect(cleanupFailed ? "/manage/courses?notice=cleanup" : "/manage/courses");
}

export async function uploadCourseThumbnailAction(
  formData: FormData,
): Promise<ThumbnailActionResult> {
  const parsed = uploadSchema.safeParse({
    courseId: getString(formData, "course_id"),
    file: formData.get("file"),
  });
  if (!parsed.success) {
    return {
      success: false,
      message: "Choose an optimized JPEG, PNG, or WebP image up to 5 MB.",
    };
  }

  const { courseId, file } = parsed.data;
  const access = await requireCourseAccess(
    courseId,
    ["owner", "instructor", "admin"],
  );
  if (!access.access) {
    if (access.response.status === 503) {
      return { success: false, message: "Unable to verify your course access." };
    }
    if (access.response.status === 401) {
      return { success: false, message: "Sign in to upload this thumbnail." };
    }
    return {
      success: false,
      message: "Course owner or instructor access is required.",
    };
  }
  const { supabase, role } = access.access;
  if (
    role === "admin" &&
    !(await canPerformAdminAction(supabase))
  ) {
    return { success: false, message: "Request limit reached. Try again shortly." };
  }

  const { data: course, error: lookupError } = await supabase
    .from("courses")
    .select("thumbnail_path,slug")
    .eq("id", courseId)
    .maybeSingle();

  if (lookupError || !course) {
    console.error("Admin thumbnail course lookup failed.", lookupError?.message);
    return { success: false, message: "Thumbnail upload failed." };
  }
  if (
    course.thumbnail_path &&
    !isOwnedThumbnailPath(courseId, course.thumbnail_path)
  ) {
    return { success: false, message: "Thumbnail upload failed." };
  }

  let output: Buffer;
  try {
    output = await processThumbnail(file);
  } catch (error) {
    if (error instanceof InvalidThumbnailError) {
      return {
        success: false,
        message: "Choose a valid JPEG, PNG, or WebP image up to 5 MB.",
      };
    }
    console.error("Admin thumbnail processing failed.", error);
    return {
      success: false,
      message: "We couldn't process this image. Try a different image or try again later.",
    };
  }

  const newPath = `courses/${courseId}/${crypto.randomUUID()}.webp`;
  const uploadBody = Uint8Array.from(output);
  const { error: uploadError } = await supabase.storage
    .from("course-thumbnails")
    .upload(newPath, uploadBody, {
      contentType: "image/webp",
      cacheControl: "3600",
      upsert: false,
    });

  if (uploadError) {
    const storageFailure = uploadError as typeof uploadError & {
      statusCode?: string | number;
    };
    const statusCode = String(storageFailure.statusCode ?? "");
    console.error("Course thumbnail storage upload failed.", {
      message: uploadError.message,
      statusCode,
      error: uploadError.name,
    });
    if (statusCode === "404") {
      return { success: false, message: "Thumbnail storage is not set up yet. Apply the latest database migrations." };
    }
    if (statusCode === "403" || statusCode === "401") {
      return { success: false, message: "Storage rejected this upload. Check the course thumbnail bucket permissions." };
    }
    if (statusCode === "413") {
      return { success: false, message: "The optimized image exceeds the storage limit. Try a smaller image." };
    }
    return { success: false, message: "Thumbnail storage failed. Check the course-thumbnails bucket and its access policies." };
  }

  const { data: updatedCourse, error: updateError } = await supabase
    .from("courses")
    .update({ thumbnail_path: newPath, thumbnail_url: null })
    .eq("id", courseId)
    .select("id")
    .maybeSingle();

  if (updateError || !updatedCourse) {
    console.error("Course thumbnail path update failed.", updateError?.message);
    const { error: cleanupError } = await supabase.storage
      .from("course-thumbnails")
      .remove([newPath]);
    if (cleanupError) {
      console.error("Failed-thumbnail cleanup failed.", cleanupError.message);
    }
    return { success: false, message: "Thumbnail upload failed." };
  }

  if (course.thumbnail_path) {
    const { error: removeError } = await supabase.storage
      .from("course-thumbnails")
      .remove([course.thumbnail_path]);
    if (removeError) {
      console.error("Previous thumbnail cleanup failed.", removeError.message);
      revalidateCourseViews(courseId, course.slug);
      return {
        success: true,
        message: "Thumbnail updated. Previous image cleanup is pending.",
        thumbnailPath: newPath,
        previewUrl: await getThumbnailPreviewUrl(supabase, newPath),
      };
    }
  }

  revalidateCourseViews(courseId, course.slug);
  return {
    success: true,
    message: "Thumbnail updated.",
    thumbnailPath: newPath,
    previewUrl: await getThumbnailPreviewUrl(supabase, newPath),
  };
}

async function getThumbnailPreviewUrl(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  path: string,
) {
  const { data, error } = await supabase.storage
    .from("course-thumbnails")
    .createSignedUrl(path, 3600);
  if (error) {
    console.error("Uploaded thumbnail preview URL creation failed.", error.message);
    return null;
  }
  return data.signedUrl;
}

export async function removeCourseThumbnailAction(
  courseIdValue: string,
): Promise<ThumbnailActionResult> {
  const parsedId = courseIdSchema.safeParse(courseIdValue);
  if (!parsedId.success) {
    return { success: false, message: "Thumbnail removal failed." };
  }

  const courseId = parsedId.data;
  const access = await requireCourseAccess(courseId, ["owner", "instructor", "admin"]);
  if (!access.access) {
    if (access.response.status === 503) {
      return { success: false, message: "Unable to verify your course access." };
    }
    return { success: false, message: "Course owner or instructor access is required." };
  }
  const { supabase, role } = access.access;
  if (role === "admin" && !(await canPerformAdminAction(supabase))) {
    return { success: false, message: "Request limit reached. Try again shortly." };
  }

  const { data: course, error: lookupError } = await supabase
    .from("courses")
    .select("thumbnail_path,slug")
    .eq("id", courseId)
    .maybeSingle();

  if (lookupError || !course) {
    console.error("Course thumbnail removal lookup failed.", lookupError?.message);
    return { success: false, message: "Thumbnail removal failed." };
  }
  if (!course.thumbnail_path) {
    return { success: true, message: "No thumbnail is set." };
  }
  if (
    course.thumbnail_path &&
    !isOwnedThumbnailPath(courseId, course.thumbnail_path)
  ) {
    return { success: false, message: "Thumbnail removal failed." };
  }

  const { data: updatedCourse, error: updateError } = await supabase
    .from("courses")
    .update({ thumbnail_path: null, thumbnail_url: null })
    .eq("id", courseId)
    .select("id")
    .maybeSingle();

  if (updateError || !updatedCourse) {
    console.error("Course thumbnail path removal failed.", updateError?.message);
    return { success: false, message: "Thumbnail removal failed." };
  }

  const removeError = course.thumbnail_path
    ? (
        await supabase.storage
          .from("course-thumbnails")
          .remove([course.thumbnail_path])
      ).error
    : null;

  revalidateCourseViews(courseId, course.slug);

  if (removeError) {
    console.error("Course thumbnail storage removal failed.", removeError.message);
    return {
      success: true,
      message: "Thumbnail removed from the course. File cleanup is pending.",
    };
  }

  return { success: true, message: "Thumbnail removed." };
}
