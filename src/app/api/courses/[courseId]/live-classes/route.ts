import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, requireCourseAccess } from "@/lib/courses/access";
import {
  cancelGoogleMeetClass,
  scheduleGoogleMeetClass,
} from "@/lib/google/calendar";

const uuidSchema = z.string().uuid();
const scheduleSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(2000).default(""),
    starts_at: z.string().datetime({ offset: true }),
    ends_at: z.string().datetime({ offset: true }),
    time_zone: z
      .string()
      .trim()
      .min(1)
      .max(100)
      .refine((value) => {
        try {
          new Intl.DateTimeFormat("en", { timeZone: value });
          return true;
        } catch {
          return false;
        }
      }, "Enter a valid time zone."),
  })
  .strict()
  .refine(
    (value) =>
      new Date(value.starts_at).getTime() > Date.now() &&
      new Date(value.ends_at).getTime() > new Date(value.starts_at).getTime(),
    { message: "Choose a future start time and a later end time." },
  );

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  if (!isSameOrigin(request)) {
    return errorResponse("Invalid request origin.", 403);
  }
  const { courseId: courseIdValue } = await params;
  const parsedCourseId = uuidSchema.safeParse(courseIdValue);
  if (!parsedCourseId.success) {
    return errorResponse("A valid course ID is required.", 400);
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("Invalid request body.", 400);
  }
  const parsed = scheduleSchema.safeParse(payload);
  if (!parsed.success) {
    return errorResponse(
      parsed.error.issues[0]?.message ?? "Enter valid live class details.",
      400,
    );
  }

  const access = await requireCourseAccess(parsedCourseId.data, [
    "owner",
    "instructor",
    "admin",
  ]);
  if (!access.access) return access.response;

  let meeting: Awaited<ReturnType<typeof scheduleGoogleMeetClass>>;
  try {
    meeting = await scheduleGoogleMeetClass(access.access.userId, {
      title: parsed.data.title,
      description: parsed.data.description,
      startsAt: new Date(parsed.data.starts_at).toISOString(),
      endsAt: new Date(parsed.data.ends_at).toISOString(),
      timeZone: parsed.data.time_zone,
    });
  } catch (error) {
    console.error("Google Meet class scheduling failed.", error);
    return errorResponse(
      error instanceof Error
        ? error.message
        : "Google Meet class could not be scheduled.",
      502,
    );
  }

  const { data, error } = await access.access.supabase
    .from("live_classes")
    .insert({
      course_id: parsedCourseId.data,
      created_by: access.access.userId,
      google_calendar_email: meeting.googleEmail,
      calendar_event_id: meeting.calendarEventId,
      title: parsed.data.title,
      description: parsed.data.description,
      starts_at: new Date(parsed.data.starts_at).toISOString(),
      ends_at: new Date(parsed.data.ends_at).toISOString(),
      time_zone: parsed.data.time_zone,
      meet_url: meeting.meetUrl,
    })
    .select(
      "id,course_id,title,description,starts_at,ends_at,meet_url,google_calendar_email,status,created_by",
    )
    .single();

  if (error || !data) {
    console.error("Live class could not be saved after Calendar creation.", error?.message);
    try {
      await cancelGoogleMeetClass(access.access.userId, meeting.calendarEventId);
    } catch (cleanupError) {
      console.error("Could not remove the unsaved Calendar event.", cleanupError);
    }
    return errorResponse("The class was created in Google Calendar but could not be saved to the course.", 500);
  }

  return NextResponse.json(data, { status: 201 });
}
