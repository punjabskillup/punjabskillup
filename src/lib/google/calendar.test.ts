import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createAdminClient: vi.fn(),
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: mocks.createAdminClient,
}));

import {
  encryptGoogleRefreshToken,
  getGoogleCalendarAuthorizationUrl,
  scheduleGoogleMeetClass,
  saveGoogleCalendarConnection,
} from "./calendar";

describe("Google Calendar account setup", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("builds an OAuth request for Calendar event access and offline refresh", () => {
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "client-id");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "client-secret");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://courses.example");

    const url = getGoogleCalendarAuthorizationUrl("csrf-state");

    expect(url.origin).toBe("https://accounts.google.com");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://courses.example/api/google/calendar/callback",
    );
    expect(url.searchParams.get("access_type")).toBe("offline");
    expect(url.searchParams.get("state")).toBe("csrf-state");
    expect(url.searchParams.get("scope")).toContain(
      "https://www.googleapis.com/auth/calendar.events",
    );
  });

  it("stores refresh tokens only as authenticated ciphertext", async () => {
    vi.stubEnv("GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY", "a".repeat(64));
    const upsert = vi.fn().mockResolvedValue({ error: null });
    mocks.createAdminClient.mockReturnValue({
      from: vi.fn().mockReturnValue({ upsert }),
    });

    await saveGoogleCalendarConnection(
      "00000000-0000-4000-8000-000000000001",
      "teacher@example.com",
      "sensitive-refresh-token",
    );

    const [stored] = upsert.mock.calls[0];
    expect(stored.encrypted_refresh_token).not.toContain("sensitive-refresh-token");
    expect(stored.encrypted_refresh_token.split(".")).toHaveLength(3);
    expect(stored.google_email).toBe("teacher@example.com");
  });

  it("creates a calendar event with a Google Meet conference", async () => {
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_ID", "client-id");
    vi.stubEnv("GOOGLE_CALENDAR_CLIENT_SECRET", "client-secret");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://courses.example");
    vi.stubEnv("GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY", "b".repeat(64));
    const storedToken = encryptGoogleRefreshToken("refresh-token");
    const maybeSingle = vi.fn().mockResolvedValue({
      data: {
        google_email: "teacher@example.com",
        encrypted_refresh_token: storedToken,
      },
      error: null,
    });
    const eq = vi.fn().mockReturnValue({ maybeSingle });
    const select = vi.fn().mockReturnValue({ eq });
    mocks.createAdminClient.mockReturnValue({
      from: vi.fn().mockReturnValue({ select }),
    });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ access_token: "access-token" }), {
          status: 200,
        }),
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            id: "calendar-event",
            hangoutLink: "https://meet.google.com/abc-defg-hij",
          }),
          { status: 200 },
        ),
      );
    vi.stubGlobal("fetch", fetchMock);

    const result = await scheduleGoogleMeetClass(
      "00000000-0000-4000-8000-000000000001",
      {
        title: "Weekly Q&A",
        description: "",
        startsAt: "2030-01-02T04:00:00.000Z",
        endsAt: "2030-01-02T05:00:00.000Z",
        timeZone: "Asia/Kolkata",
      },
    );

    expect(result).toEqual({
      calendarEventId: "calendar-event",
      googleEmail: "teacher@example.com",
      meetUrl: "https://meet.google.com/abc-defg-hij",
    });
    const [eventUrl, eventOptions] = fetchMock.mock.calls[1];
    expect(String(eventUrl)).toContain("conferenceDataVersion=1");
    expect(typeof eventOptions.body).toBe("string");
    expect(JSON.parse(String(eventOptions.body))).toMatchObject({
      summary: "Weekly Q&A",
      start: {
        dateTime: "2030-01-02T04:00:00.000Z",
        timeZone: "Asia/Kolkata",
      },
      conferenceData: {
        createRequest: {
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    });
  });

  it("rejects a malformed token encryption key", () => {
    vi.stubEnv("GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY", "short-key");
    expect(() => encryptGoogleRefreshToken("token")).toThrow(
      "Google Calendar token encryption is not configured",
    );
  });
});
