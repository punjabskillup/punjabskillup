import { NextResponse, type NextRequest } from "next/server";
import { courseCreateSchema } from "@/lib/courses/mutations";
import { createClient } from "@/lib/supabase/server";

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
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

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) {
    return errorResponse("Invalid request origin.", 403);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("Invalid request body.", 400);
  }
  const parsed = courseCreateSchema.safeParse(payload);
  if (!parsed.success) {
    return errorResponse("Enter valid course details.", 400);
  }

  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch (error) {
    console.error("Could not initialize course creation.", error);
    return errorResponse("Course creation is unavailable.", 503);
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) {
    console.error("Course creation authentication check failed.", userError.message);
    return errorResponse("Unable to verify your sign-in.", 503);
  }
  if (!user) {
    return errorResponse("Sign in to create a course.", 401);
  }

  const [
    { data: isAdmin, error: adminError },
    { data: hasInstructorRole, error: roleError },
    { data: isLegacyCourseEditor, error: editorError },
  ] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase.rpc("has_role", { p_role: "instructor" }),
    supabase.rpc("is_course_editor"),
  ]);
  if (adminError || roleError || editorError) {
    console.error(
      "Course creation role check failed.",
      adminError?.message,
      roleError?.message,
      editorError?.message,
    );
    return errorResponse("Unable to verify your course permissions.", 503);
  }
  if (!isAdmin && !hasInstructorRole && !isLegacyCourseEditor) {
    return errorResponse("Instructor access is required to create a course.", 403);
  }

  const { data: course, error } = await supabase
    .from("courses")
    .insert({
      slug: makeSlug(parsed.data.title),
      title: parsed.data.title,
      description: parsed.data.description,
      thumbnail_url: parsed.data.thumbnail_url ?? null,
      price_inr: parsed.data.price_inr,
      is_published: false,
      created_by: user.id,
    })
    .select("id,slug,title,description,thumbnail_url,price_inr,is_published,workflow_status,created_by")
    .single();

  if (error || !course) {
    if (error) {
      console.error("Course creation failed.", error.message);
    }
    return errorResponse("The course could not be created.", error?.code === "23505" ? 409 : 500);
  }

  return NextResponse.json(course, { status: 201 });
}
