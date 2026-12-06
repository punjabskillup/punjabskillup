import "server-only";

import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export type CourseAccessRole = "owner" | "instructor" | "assistant" | "admin";

type CourseAccess = {
  supabase: Awaited<ReturnType<typeof createClient>>;
  userId: string;
  role: CourseAccessRole;
};

type CourseAccessResult =
  | { access: CourseAccess; response: null }
  | { access: null; response: NextResponse };

export async function requireCourseAccess(
  courseId: string,
  allowedRoles: CourseAccessRole[],
): Promise<CourseAccessResult> {
  let supabase: Awaited<ReturnType<typeof createClient>>;
  try {
    supabase = await createClient();
  } catch (error) {
    console.error("Could not initialize course access check.", error);
    return {
      access: null,
      response: errorResponse("Unable to verify course access.", 503),
    };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();
  if (userError) {
    console.error("Course mutation authentication check failed.", userError.message);
    return {
      access: null,
      response: errorResponse("Unable to verify your sign-in.", 503),
    };
  }
  if (!user) {
    return {
      access: null,
      response: errorResponse("Sign in to manage this course.", 401),
    };
  }

  const [
    { data: isAdmin, error: adminError },
    { data: membership, error: membershipError },
  ] = await Promise.all([
    supabase.rpc("is_admin"),
    supabase
      .from("course_members")
      .select("role")
      .eq("course_id", courseId)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);
  if (adminError || membershipError) {
    console.error(
      "Course role verification failed.",
      adminError?.message,
      membershipError?.message,
    );
    return {
      access: null,
      response: errorResponse("Unable to verify your course role.", 503),
    };
  }

  const role: CourseAccessRole | null = isAdmin
    ? "admin"
    : membership?.role === "owner" ||
        membership?.role === "instructor" ||
        membership?.role === "assistant"
      ? membership.role
      : null;
  if (!role || !allowedRoles.includes(role)) {
    return {
      access: null,
      response: errorResponse("You do not have permission to change this course.", 403),
    };
  }

  return {
    access: { supabase, userId: user.id, role },
    response: null,
  };
}

export function errorResponse(message: string, status: number) {
  return NextResponse.json(
    { message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
