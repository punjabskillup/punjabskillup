import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireCourseAccess: vi.fn(),
  scheduleGoogleMeetClass: vi.fn(),
}));

vi.mock("@/lib/courses/access", () => ({
  errorResponse: (message: string, status: number) =>
    Response.json({ message }, { status }),
  requireCourseAccess: mocks.requireCourseAccess,
}));

vi.mock("@/lib/google/calendar", () => ({
  scheduleGoogleMeetClass: mocks.scheduleGoogleMeetClass,
  cancelGoogleMeetClass: vi.fn(),
}));

import { POST } from "./route";

const courseId = "00000000-0000-4000-8000-000000000001";
const userId = "00000000-0000-4000-8000-000000000002";
const scheduledClass = {
  id: "00000000-0000-4000-8000-000000000003",
  course_id: courseId,
  title: "Weekly Q&A",
  description: "Bring your questions.",
  starts_at: "2030-01-02T04:00:00.000Z",
  ends_at: "2030-01-02T05:00:00.000Z",
  time_zone: "Asia/Kolkata",
  meet_url: "https://meet.google.com/abc-defg-hij",
  google_calendar_email: "teacher@example.com",
  status: "scheduled",
  created_by: userId,
};

function setup() {
  const single = vi.fn().mockResolvedValue({
    data: scheduledClass,
    error: null,
  });
  const select = vi.fn().mockReturnValue({ single });
  const insert = vi.fn().mockReturnValue({ select });
  const supabase = { from: vi.fn().mockReturnValue({ insert }) };
  mocks.requireCourseAccess.mockResolvedValue({
    access: { userId, supabase, role: "instructor" },
    response: null,
  });
  mocks.scheduleGoogleMeetClass.mockResolvedValue({
    calendarEventId: "google-event-id",
    googleEmail: "teacher@example.com",
    meetUrl: scheduledClass.meet_url,
  });
  return { supabase, insert };
}

function createRequest(payload: unknown) {
  return new NextRequest(`http://localhost/api/courses/${courseId}/live-classes`, {
    method: "POST",
    headers: {
      origin: "http://localhost",
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

describe("live class scheduling API", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects non-future or invalid-time-zone schedules before connecting to Google", async () => {
    setup();

    const response = await POST(
      createRequest({
        title: "Past class",
        starts_at: "2020-01-02T04:00:00.000Z",
        ends_at: "2020-01-02T05:00:00.000Z",
        time_zone: "Not/A_Timezone",
      }),
      { params: Promise.resolve({ courseId }) },
    );

    expect(response.status).toBe(400);
    expect(mocks.requireCourseAccess).not.toHaveBeenCalled();
    expect(mocks.scheduleGoogleMeetClass).not.toHaveBeenCalled();
  });

  it("creates a Calendar meeting and stores its Meet link in the course", async () => {
    const { insert } = setup();

    const response = await POST(
      createRequest({
        title: " Weekly Q&A ",
        description: " Bring your questions. ",
        starts_at: scheduledClass.starts_at,
        ends_at: scheduledClass.ends_at,
        time_zone: "Asia/Kolkata",
      }),
      { params: Promise.resolve({ courseId }) },
    );

    expect(response.status).toBe(201);
    expect(mocks.scheduleGoogleMeetClass).toHaveBeenCalledWith(userId, {
      title: "Weekly Q&A",
      description: "Bring your questions.",
      startsAt: scheduledClass.starts_at,
      endsAt: scheduledClass.ends_at,
      timeZone: "Asia/Kolkata",
    });
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        course_id: courseId,
        created_by: userId,
        calendar_event_id: "google-event-id",
        meet_url: scheduledClass.meet_url,
        time_zone: "Asia/Kolkata",
      }),
    );
    await expect(response.json()).resolves.toMatchObject(scheduledClass);
  });
});
