import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, requireCourseAccess } from "@/lib/courses/access";
import { cancelGoogleMeetClass } from "@/lib/google/calendar";

const uuidSchema = z.string().uuid();

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string; classId: string }> },
) {
  if (!isSameOrigin(request)) {
    return errorResponse("Invalid request origin.", 403);
  }
  const { courseId: courseIdValue, classId: classIdValue } = await params;
  const courseId = uuidSchema.safeParse(courseIdValue);
  const classId = uuidSchema.safeParse(classIdValue);
  if (!courseId.success || !classId.success) {
    return errorResponse("A valid course and class ID are required.", 400);
  }

  const access = await requireCourseAccess(courseId.data, [
    "owner",
    "instructor",
    "admin",
  ]);
  if (!access.access) return access.response;

  const { data: liveClass, error: lookupError } = await access.access.supabase
    .from("live_classes")
    .select("id,calendar_event_id,created_by,status")
    .eq("course_id", courseId.data)
    .eq("id", classId.data)
    .maybeSingle();
  if (lookupError) {
    console.error("Live class cancellation lookup failed.", lookupError.message);
    return errorResponse("The live class could not be loaded.", 500);
  }
  if (!liveClass) return errorResponse("Live class not found.", 404);
  if (liveClass.created_by !== access.access.userId) {
    return errorResponse("Only the instructor who scheduled this class can cancel it.", 403);
  }
  if (liveClass.status === "cancelled") {
    return NextResponse.json({ cancelled: true });
  }

  try {
    await cancelGoogleMeetClass(
      access.access.userId,
      liveClass.calendar_event_id,
    );
  } catch (error) {
    console.error("Google Meet class cancellation failed.", error);
    return errorResponse("Google Calendar could not cancel this class. Try again.", 502);
  }

  const { error: updateError } = await access.access.supabase
    .from("live_classes")
    .update({ status: "cancelled", updated_at: new Date().toISOString() })
    .eq("course_id", courseId.data)
    .eq("id", classId.data);
  if (updateError) {
    console.error("Cancelled Calendar event status could not be saved.", updateError.message);
    return errorResponse("Google Calendar cancelled the class, but the course timeline could not be updated.", 500);
  }

  return NextResponse.json({ cancelled: true });
}
