import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireCourseAccess } from "@/lib/courses/access";
import { getGoogleCalendarAuthorizationUrl } from "@/lib/google/calendar";

const courseIdSchema = z.string().uuid();
const stateCookie = "google-calendar-oauth-state";
const courseCookie = "google-calendar-course-id";

export async function GET(request: NextRequest) {
  const parsedCourseId = courseIdSchema.safeParse(
    request.nextUrl.searchParams.get("courseId"),
  );
  if (!parsedCourseId.success) {
    return NextResponse.json({ error: "A valid course ID is required." }, { status: 400 });
  }

  const access = await requireCourseAccess(parsedCourseId.data, [
    "owner",
    "instructor",
    "admin",
  ]);
  if (!access.access) return access.response;

  const state = randomBytes(32).toString("hex");
  let authorizationUrl: URL;
  try {
    authorizationUrl = getGoogleCalendarAuthorizationUrl(state);
  } catch (error) {
    console.error("Google Calendar OAuth configuration is incomplete.", error);
    const url = new URL(
      `/instructor/courses/${parsedCourseId.data}/live-classes?calendar=error&reason=configuration`,
      request.url,
    );
    return NextResponse.redirect(url);
  }

  const response = NextResponse.redirect(authorizationUrl);
  const secure = request.nextUrl.protocol === "https:";
  const cookieOptions = {
    httpOnly: true,
    secure,
    sameSite: "lax" as const,
    maxAge: 600,
    path: "/api/google/calendar/callback",
  };
  response.cookies.set(stateCookie, state, cookieOptions);
  response.cookies.set(courseCookie, parsedCourseId.data, cookieOptions);
  return response;
}
