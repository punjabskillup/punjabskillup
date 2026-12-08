import "server-only";

import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

const GOOGLE_TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token";
const GOOGLE_CALENDAR_API = "https://www.googleapis.com/calendar/v3";
const GOOGLE_USERINFO_ENDPOINT = "https://openidconnect.googleapis.com/v1/userinfo";
const GOOGLE_CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.events";

type GoogleTokenResponse = {
  access_token?: string;
  refresh_token?: string;
  error?: string;
  error_description?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getEncryptionKey() {
  const key = process.env.GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY;
  if (!key || !/^[0-9a-f]{64}$/i.test(key)) {
    throw new Error(
      "Google Calendar token encryption is not configured. Set GOOGLE_CALENDAR_TOKEN_ENCRYPTION_KEY to a 32-byte hex key.",
    );
  }
  return Buffer.from(key, "hex");
}

function getGoogleConfig() {
  const clientId = process.env.GOOGLE_CALENDAR_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CALENDAR_CLIENT_SECRET;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL;
  if (!clientId || !clientSecret || !siteUrl) {
    throw new Error(
      "Google Calendar is not configured. Set the Google Calendar OAuth client and site URL.",
    );
  }
  const origin = new URL(siteUrl);
  if (origin.protocol !== "https:" && origin.hostname !== "localhost") {
    throw new Error("NEXT_PUBLIC_SITE_URL must use HTTPS outside local development.");
  }
  return {
    clientId,
    clientSecret,
    callbackUrl: new URL("/api/google/calendar/callback", origin).toString(),
  };
}

export function getGoogleCalendarAuthorizationUrl(state: string) {
  const config = getGoogleConfig();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.callbackUrl);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", `openid email ${GOOGLE_CALENDAR_SCOPE}`);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("include_granted_scopes", "true");
  url.searchParams.set("state", state);
  return url;
}

export function encryptGoogleRefreshToken(token: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", getEncryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return [
    iv.toString("hex"),
    cipher.getAuthTag().toString("hex"),
    encrypted.toString("hex"),
  ].join(".");
}

function decryptGoogleRefreshToken(value: string) {
  const [ivHex, tagHex, ciphertextHex, extra] = value.split(".");
  if (
    extra !== undefined ||
    !ivHex ||
    !/^[0-9a-f]{24}$/i.test(ivHex) ||
    !tagHex ||
    !/^[0-9a-f]{32}$/i.test(tagHex) ||
    !ciphertextHex ||
    !/^(?:[0-9a-f]{2})+$/i.test(ciphertextHex)
  ) {
    throw new Error("The stored Google Calendar connection is invalid.");
  }
  const decipher = createDecipheriv(
    "aes-256-gcm",
    getEncryptionKey(),
    Buffer.from(ivHex, "hex"),
  );
  decipher.setAuthTag(Buffer.from(tagHex, "hex"));
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertextHex, "hex")),
    decipher.final(),
  ]).toString("utf8");
}

async function postTokenForm(values: URLSearchParams): Promise<GoogleTokenResponse> {
  const response = await fetch(GOOGLE_TOKEN_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: values,
    cache: "no-store",
  });
  const result: unknown = await response.json();
  if (!isRecord(result)) {
    throw new Error("Google returned an invalid OAuth response.");
  }
  const tokenResult: GoogleTokenResponse = {
    access_token:
      typeof result.access_token === "string" ? result.access_token : undefined,
    refresh_token:
      typeof result.refresh_token === "string" ? result.refresh_token : undefined,
    error: typeof result.error === "string" ? result.error : undefined,
    error_description:
      typeof result.error_description === "string"
        ? result.error_description
        : undefined,
  };
  if (!response.ok) {
    throw new Error(
      tokenResult.error_description ??
        tokenResult.error ??
        "Google Calendar authorization failed.",
    );
  }
  return tokenResult;
}

export async function exchangeGoogleCalendarCode(code: string) {
  const config = getGoogleConfig();
  return postTokenForm(
    new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.callbackUrl,
      grant_type: "authorization_code",
    }),
  );
}

export async function getGoogleAccountEmail(accessToken: string) {
  const response = await fetch(GOOGLE_USERINFO_ENDPOINT, {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  const result: unknown = await response.json();
  if (!response.ok || !isRecord(result) || typeof result.email !== "string") {
    throw new Error("Google did not return the connected account email.");
  }
  return result.email;
}

export async function saveGoogleCalendarConnection(
  userId: string,
  googleEmail: string,
  refreshToken?: string,
) {
  const admin = createAdminClient();
  let tokenToStore = refreshToken;
  if (!tokenToStore) {
    const { data, error } = await admin
      .from("google_calendar_connections")
      .select("encrypted_refresh_token")
      .eq("user_id", userId)
      .maybeSingle();
    if (error) throw error;
    tokenToStore = data?.encrypted_refresh_token
      ? decryptGoogleRefreshToken(data.encrypted_refresh_token)
      : undefined;
  }
  if (!tokenToStore) {
    throw new Error("Google did not provide a refresh token. Reconnect and approve access.");
  }

  const { error } = await admin.from("google_calendar_connections").upsert(
    {
      user_id: userId,
      google_email: googleEmail,
      encrypted_refresh_token: encryptGoogleRefreshToken(tokenToStore),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id" },
  );
  if (error) throw error;
}

async function getCalendarConnection(userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("google_calendar_connections")
    .select("google_email,encrypted_refresh_token")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  if (!data) {
    throw new Error("Connect your Google Calendar before scheduling a live class.");
  }
  return {
    googleEmail: data.google_email,
    refreshToken: decryptGoogleRefreshToken(data.encrypted_refresh_token),
  };
}

export async function hasGoogleCalendarConnection(userId: string) {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("google_calendar_connections")
    .select("google_email")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data?.google_email ?? null;
}

async function getAccessToken(userId: string) {
  const config = getGoogleConfig();
  const connection = await getCalendarConnection(userId);
  const token = await postTokenForm(
    new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: connection.refreshToken,
      grant_type: "refresh_token",
    }),
  );
  if (!token.access_token) {
    throw new Error("Google could not refresh the Calendar connection. Reconnect your account.");
  }
  return { accessToken: token.access_token, googleEmail: connection.googleEmail };
}

async function calendarRequest(
  accessToken: string,
  url: URL,
  init: RequestInit,
): Promise<Record<string, unknown> | undefined> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    cache: "no-store",
  });
  if (response.status === 404 && init.method === "DELETE") return;
  if (!response.ok) {
    const result: unknown = await response.json().catch(() => null);
    const message =
      typeof result === "object" &&
      result !== null &&
      "error" in result &&
      typeof result.error === "object" &&
      result.error !== null &&
      "message" in result.error &&
      typeof result.error.message === "string"
        ? result.error.message
        : "Google Calendar request failed.";
    throw new Error(message);
  }
  if (init.method === "DELETE") return;
  const result: unknown = await response.json();
  if (!isRecord(result)) {
    throw new Error("Google Calendar returned an invalid event response.");
  }
  return result;
}

type ScheduleLiveClassInput = {
  title: string;
  description: string;
  startsAt: string;
  endsAt: string;
  timeZone: string;
};

export async function scheduleGoogleMeetClass(
  userId: string,
  input: ScheduleLiveClassInput,
) {
  const { accessToken, googleEmail } = await getAccessToken(userId);
  const eventUrl = new URL(`${GOOGLE_CALENDAR_API}/calendars/primary/events`);
  eventUrl.searchParams.set("conferenceDataVersion", "1");
  eventUrl.searchParams.set("sendUpdates", "all");
  const requestId = randomUUID();
  let created = await calendarRequest(accessToken, eventUrl, {
    method: "POST",
    body: JSON.stringify({
      summary: input.title,
      description: input.description,
      start: { dateTime: input.startsAt, timeZone: input.timeZone },
      end: { dateTime: input.endsAt, timeZone: input.timeZone },
      conferenceData: {
        createRequest: {
          requestId,
          conferenceSolutionKey: { type: "hangoutsMeet" },
        },
      },
    }),
  });
  if (!created || typeof created.id !== "string") {
    throw new Error("Google Calendar did not return the scheduled event.");
  }
  const calendarEventId = created.id;

  let meetUrl = getMeetUrl(created);
  for (let attempt = 0; !meetUrl && attempt < 5; attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    const lookupUrl = new URL(
      `${GOOGLE_CALENDAR_API}/calendars/primary/events/${encodeURIComponent(calendarEventId)}`,
    );
    created = await calendarRequest(accessToken, lookupUrl, { method: "GET" });
    if (created) meetUrl = getMeetUrl(created);
  }
  if (!meetUrl) {
    try {
      await cancelGoogleMeetClass(userId, calendarEventId);
    } catch (error) {
      console.error("Could not remove a Calendar event without a Meet link.", error);
    }
    throw new Error("Google Calendar created the event but did not return a Meet link. Try again.");
  }
  return { calendarEventId, googleEmail, meetUrl };
}

function getMeetUrl(event: Record<string, unknown>) {
  return typeof event.hangoutLink === "string"
    ? event.hangoutLink
    : getVideoEntryPoint(event.conferenceData);
}

function getVideoEntryPoint(value: unknown) {
  if (!isRecord(value) || !Array.isArray(value.entryPoints)) {
    return null;
  }
  const videoEntry = value.entryPoints.find(
    (entry) =>
      isRecord(entry) &&
      entry.entryPointType === "video" &&
      typeof entry.uri === "string",
  );
  return isRecord(videoEntry) && typeof videoEntry.uri === "string"
    ? videoEntry.uri
    : null;
}

export async function cancelGoogleMeetClass(userId: string, eventId: string) {
  const { accessToken } = await getAccessToken(userId);
  const eventUrl = new URL(
    `${GOOGLE_CALENDAR_API}/calendars/primary/events/${encodeURIComponent(eventId)}`,
  );
  await calendarRequest(accessToken, eventUrl, { method: "DELETE" });
}
