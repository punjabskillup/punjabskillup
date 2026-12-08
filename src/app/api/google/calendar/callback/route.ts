import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireCourseAccess } from "@/lib/courses/access";
import {
  exchangeGoogleCalendarCode,
  getGoogleAccountEmail,
  saveGoogleCalendarConnection,
} from "@/lib/google/calendar";
import { createClient } from "@/lib/supabase/server";

const courseIdSchema = z.string().uuid();
const stateCookie = "google-calendar-oauth-state";
const courseCookie = "google-calendar-course-id";

function stateMatches(state: string | null, cookieState: string | undefined) {
  if (!state || !cookieState || state.length !== cookieState.length) return false;
  return timingSafeEqual(Buffer.from(state), Buffer.from(cookieState));
}

function callbackResponse(
  request: NextRequest,
  courseId: string | null,
  result: "connected" | "error",
  reason?: string,
) {
  const path = courseId
    ? `/instructor/courses/${courseId}/live-classes`
    : "/instructor";
  const url = new URL(path, request.url);
  url.searchParams.set("calendar", result);
  if (reason) url.searchParams.set("reason", reason);
  const response = NextResponse.redirect(url);
  const secure = request.nextUrl.protocol === "https:";
  response.cookies.set(stateCookie, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: 0,
    path: "/api/google/calendar/callback",
  });
  response.cookies.set(courseCookie, "", {
    httpOnly: true,
    secure,
    sameSite: "lax",
    maxAge: 0,
    path: "/api/google/calendar/callback",
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(request: NextRequest) {
  const courseId = courseIdSchema.safeParse(
    request.cookies.get(courseCookie)?.value,
  ).data ?? null;
  const state = request.nextUrl.searchParams.get("state");
  if (!stateMatches(state, request.cookies.get(stateCookie)?.value)) {
    return callbackResponse(request, courseId, "error", "state");
  }

  const oauthError = request.nextUrl.searchParams.get("error");
  if (oauthError) {
    return callbackResponse(request, courseId, "error", "denied");
  }
  const code = request.nextUrl.searchParams.get("code");
  if (!code || !courseId) {
    return callbackResponse(request, courseId, "error", "callback");
  }

  try {
    const access = await requireCourseAccess(courseId, [
      "owner",
      "instructor",
      "admin",
    ]);
    if (!access.access) {
      return callbackResponse(request, courseId, "error", "access");
    }

    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();
    if (userError || !user) {
      return callbackResponse(request, courseId, "error", "signin");
    }

    const tokens = await exchangeGoogleCalendarCode(code);
    if (!tokens.access_token) {
      throw new Error("Google did not return an access token.");
    }
    const googleEmail = await getGoogleAccountEmail(tokens.access_token);
    await saveGoogleCalendarConnection(user.id, googleEmail, tokens.refresh_token);
    return callbackResponse(request, courseId, "connected");
  } catch (error) {
    console.error("Google Calendar connection failed.", error);
    return callbackResponse(request, courseId, "error", "connection");
  }
}
