import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  errorResponse,
  requireCourseAccess,
  type CourseAccessRole,
} from "@/lib/courses/access";
import {
  courseMutationSchema,
  type CourseMutation,
} from "@/lib/courses/mutations";
import { getBunnyVideoId, getYouTubeVideoId } from "@/lib/courses";
import { revalidateCourseViews } from "@/lib/courses/revalidate";

const courseIdSchema = z.string().uuid();

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

function databaseErrorResponse(
  error: { code?: string; message: string },
  operation: string,
) {
  console.error(`Course ${operation} failed.`, error.message);
  if (error.message.includes("Complete course details")) {
    return errorResponse(
      "Before publishing, add a course title, description, and valid price.",
      400,
    );
  }
  if (error.message.includes("lectures_published_content_check")) {
    return errorResponse(
      "A lesson is missing required content. Apply the latest course publishing migration, then retry.",
      400,
    );
  }
  if (["PGRST204", "PGRST202", "42703"].includes(error.code ?? "")) {
    return errorResponse(
      "Course database fields are missing. Apply the latest PunjabSkillUp migrations, then retry.",
      503,
    );
  }
  const status =
    error.code === "42501"
      ? 403
      : error.code === "23505" || error.code === "23503"
        ? 409
        : error.code === "23514" || error.code === "22023"
          ? 400
          : 500;
  const message =
    status === 403
      ? "You do not have permission to change this course."
      : status === 409
        ? "This change conflicts with existing course content."
        : status === 400
          ? error.code === "23514"
            ? "A course or lesson field violates a publishing requirement. Check the course details and lesson content, then retry."
            : "The course change is not valid."
          : "The course could not be updated.";
  return errorResponse(message, status);
}

function allowedRolesFor(mutation: CourseMutation): CourseAccessRole[] {
  if (
    mutation.type === "course.member.add" ||
    mutation.type === "course.member.remove" ||
    (mutation.type === "course.update" && mutation.price_inr !== undefined)
  ) {
    return ["owner", "admin"];
  }
  return ["owner", "instructor", "admin"];
}

function lessonContentFields(lesson: {
  lesson_type: "video" | "text" | "quiz" | "assignment" | "material";
  description?: string;
  video_provider?: "youtube" | "bunny" | null;
  video_ref?: string | null;
  text_content?: string;
  material_url?: string | null;
}) {
  const videoRef =
    lesson.lesson_type === "video" &&
    lesson.video_provider &&
    lesson.video_ref
      ? lesson.video_provider === "bunny"
        ? getBunnyVideoId(lesson.video_ref)
        : getYouTubeVideoId(lesson.video_ref)
      : null;

  if (lesson.lesson_type === "video" && !videoRef) {
    return null;
  }

  return {
    lesson_type: lesson.lesson_type,
    description: lesson.description?.trim() ?? "",
    video_provider:
      lesson.lesson_type === "video" ? lesson.video_provider ?? null : null,
    video_ref: lesson.lesson_type === "video" ? videoRef : null,
    text_content:
      lesson.lesson_type === "text"
        ? lesson.text_content?.trim() ?? ""
        : null,
    material_url:
      lesson.lesson_type === "material" ? lesson.material_url ?? null : null,
  };
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  return mutateCourse(request, params);
}

async function mutateCourse(
  request: NextRequest,
  params: Promise<{ courseId: string }>,
) {
  if (!isSameOrigin(request)) {
    return errorResponse("Invalid request origin.", 403);
  }

  const { courseId: courseIdValue } = await params;
  const courseId = courseIdSchema.safeParse(courseIdValue);
  if (!courseId.success) {
    return errorResponse("A valid course ID is required.", 400);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("Invalid request body.", 400);
  }

  const parsed = courseMutationSchema.safeParse(payload);
  if (!parsed.success) {
    return errorResponse("The course change is not valid.", 400);
  }

  const access = await requireCourseAccess(
    courseId.data,
    allowedRolesFor(parsed.data),
  );
  if (!access.access) {
    return access.response;
  }

  const { supabase } = access.access;
  const mutation = parsed.data;

  if (mutation.type === "chapter.create") {
    const { data, error } = await supabase
      .from("chapters")
      .insert({
        course_id: courseId.data,
        title: mutation.title,
        description: mutation.description ?? "",
        position: mutation.position,
      })
      .select("id,course_id,title,description,position")
      .single();
    if (error) return databaseErrorResponse(error, "chapter creation");
    return NextResponse.json(data, { status: 201 });
  }

  if (mutation.type === "chapter.update") {
    const { data, error } = await supabase
      .from("chapters")
      .update({
        ...(mutation.title === undefined ? {} : { title: mutation.title }),
        ...(mutation.description === undefined
          ? {}
          : { description: mutation.description }),
      })
      .eq("course_id", courseId.data)
      .eq("id", mutation.chapter_id)
      .select("id,course_id,title,description,position")
      .maybeSingle();
    if (error) return databaseErrorResponse(error, "chapter update");
    if (!data) return errorResponse("Chapter not found.", 404);
    return NextResponse.json(data);
  }

  if (mutation.type === "chapter.delete") {
    const { data, error } = await supabase
      .from("chapters")
      .delete()
      .eq("course_id", courseId.data)
      .eq("id", mutation.chapter_id)
      .select("id")
      .maybeSingle();
    if (error) return databaseErrorResponse(error, "chapter deletion");
    if (!data) return errorResponse("Chapter not found.", 404);
    return NextResponse.json({ deleted: true });
  }

  if (mutation.type === "chapter.reorder") {
    const { error } = await supabase.rpc("reorder_course_chapters", {
      p_course_id: courseId.data,
      p_chapter_ids: mutation.chapter_ids,
    });
    if (error) return databaseErrorResponse(error, "chapter reordering");
    return NextResponse.json({ reordered: true });
  }

  if (mutation.type === "lesson.create") {
    const content = lessonContentFields(mutation);
    if (!content) {
      return errorResponse("Enter a valid video ID or URL.", 400);
    }

    const { data, error } = await supabase
      .from("lectures")
      .insert({
        course_id: courseId.data,
        chapter_id: mutation.chapter_id,
        title: mutation.title,
        position: mutation.position,
        ...content,
        ...(mutation.is_free === undefined ? {} : { is_free: mutation.is_free }),
        ...(mutation.is_published === undefined
          ? {}
          : { is_published: mutation.is_published }),
      })
      .select("id,course_id,chapter_id,title,description,position,lesson_type,video_provider,video_ref,text_content,material_url,is_free,is_published")
      .single();
    if (error) return databaseErrorResponse(error, "lesson creation");
    return NextResponse.json(data, { status: 201 });
  }

  if (mutation.type === "lesson.update") {
    const content = lessonContentFields(mutation);
    if (!content) {
      return errorResponse("Enter a valid video ID or URL.", 400);
    }

    const { data, error } = await supabase
      .from("lectures")
      .update({
        chapter_id: mutation.chapter_id,
        title: mutation.title,
        ...content,
        ...(mutation.is_free === undefined ? {} : { is_free: mutation.is_free }),
        ...(mutation.is_published === undefined
          ? {}
          : { is_published: mutation.is_published }),
      })
      .eq("course_id", courseId.data)
      .eq("id", mutation.lesson_id)
      .select("id,course_id,chapter_id,title,description,position,lesson_type,video_provider,video_ref,text_content,material_url,is_free,is_published")
      .maybeSingle();
    if (error) return databaseErrorResponse(error, "lesson update");
    if (!data) return errorResponse("Lesson not found.", 404);
    return NextResponse.json(data);
  }

  if (mutation.type === "lesson.delete") {
    const { data, error } = await supabase
      .from("lectures")
      .delete()
      .eq("course_id", courseId.data)
      .eq("id", mutation.lesson_id)
      .select("id")
      .maybeSingle();
    if (error) return databaseErrorResponse(error, "lesson deletion");
    if (!data) return errorResponse("Lesson not found.", 404);
    return NextResponse.json({ deleted: true });
  }

  if (mutation.type === "lesson.reorder") {
    const { error } = await supabase.rpc("reorder_course_lessons", {
      p_course_id: courseId.data,
      p_lecture_ids: mutation.lesson_ids,
    });
    if (error) return databaseErrorResponse(error, "lesson reordering");
    return NextResponse.json({ reordered: true });
  }

  if (mutation.type === "course.update") {
    const updates = {
      thumbnail_url: null,
      ...(mutation.title === undefined ? {} : { title: mutation.title }),
      ...(mutation.description === undefined
        ? {}
        : { description: mutation.description }),
      ...(mutation.duration_label === undefined
        ? {}
        : { duration_label: mutation.duration_label }),
      ...(mutation.medium === undefined ? {} : { medium: mutation.medium }),
      ...(mutation.batch_start_date === undefined
        ? {}
        : { batch_start_date: mutation.batch_start_date }),
      ...(mutation.price_inr === undefined
        ? {}
        : { price_inr: mutation.price_inr }),
    };
    const { data, error } = await supabase
      .from("courses")
      .update(updates)
      .eq("id", courseId.data)
      .select("id,slug,title,description,price_inr,is_published,workflow_status,duration_label,medium,batch_start_date")
      .maybeSingle();
    if (error) return databaseErrorResponse(error, "course update");
    if (!data) return errorResponse("Course not found.", 404);
    revalidateCourseViews(data.id, data.slug);
    return NextResponse.json(data);
  }

  if (mutation.type === "course.workflow") {
    const { data, error } = await supabase
      .from("courses")
      .update({ workflow_status: mutation.workflow_status })
      .eq("id", courseId.data)
      .select("id,slug,workflow_status,is_published")
      .maybeSingle();
    if (error) return databaseErrorResponse(error, "workflow transition");
    if (!data) return errorResponse("Course not found.", 404);
    revalidateCourseViews(data.id, data.slug);
    return NextResponse.json(data);
  }

  if (mutation.type === "course.member.add") {
    const { data, error } = await supabase
      .from("course_members")
      .upsert(
        {
          course_id: courseId.data,
          user_id: mutation.user_id,
          role: mutation.role,
        },
        { onConflict: "course_id,user_id" },
      )
      .select("course_id,user_id,role")
      .single();
    if (error) return databaseErrorResponse(error, "member update");
    return NextResponse.json(data, { status: 201 });
  }

  if (mutation.type === "course.member.remove") {
    const { data, error } = await supabase
      .from("course_members")
      .delete()
      .eq("course_id", courseId.data)
      .eq("user_id", mutation.user_id)
      .select("user_id")
      .maybeSingle();
    if (error) return databaseErrorResponse(error, "member removal");
    if (!data) return errorResponse("Course member not found.", 404);
    return NextResponse.json({ removed: true });
  }

  return errorResponse("Unsupported course change.", 400);
}
