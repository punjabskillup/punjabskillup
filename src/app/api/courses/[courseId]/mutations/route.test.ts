import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

import { POST } from "./route";

const courseId = "00000000-0000-4000-8000-000000000001";
const chapterId = "00000000-0000-4000-8000-000000000002";
const userId = "00000000-0000-4000-8000-000000000003";

function setup(role: string | null) {
  const membershipQuery = {
    select: vi.fn(),
    eq: vi.fn(),
    maybeSingle: vi.fn(),
  };
  membershipQuery.select.mockReturnValue(membershipQuery);
  membershipQuery.eq.mockReturnValue(membershipQuery);
  membershipQuery.maybeSingle.mockResolvedValue({
    data: role ? { role } : null,
    error: null,
  });

  const insert = vi.fn().mockReturnValue({
    select: vi.fn().mockReturnValue({
      single: vi.fn().mockResolvedValue({
        data: {
          id: "00000000-0000-4000-8000-000000000004",
          course_id: courseId,
          chapter_id: chapterId,
          title: "First lesson",
          position: 1,
          video_provider: "youtube",
          video_ref: "M7lc1UVf-VE",
          is_free: false,
          is_published: false,
        },
        error: null,
      }),
    }),
  });
  const lectureQuery = { insert };
  const rpc = vi.fn((name: string) =>
    Promise.resolve({
      data: name === "is_admin" ? false : null,
      error: null,
    }),
  );
  const supabase = {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user: { id: userId } },
        error: null,
      }),
    },
    rpc,
    from: vi.fn((table: string) => {
      if (table === "course_members") return membershipQuery;
      if (table === "lectures") return lectureQuery;
      throw new Error(`Unexpected table: ${table}`);
    }),
  };
  mocks.createClient.mockResolvedValue(supabase);
  return { supabase, insert, rpc };
}

function createRequest(payload: unknown) {
  return new NextRequest(`http://localhost/api/courses/${courseId}/mutations`, {
    method: "POST",
    headers: {
      origin: "http://localhost",
      "content-type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

describe("course mutation API", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("rejects malformed content before accessing the session", async () => {
    const { supabase } = setup("instructor");

    const response = await POST(
      createRequest({
        type: "lesson.create",
        chapter_id: chapterId,
        title: "Invalid lesson",
        position: 1,
        video_provider: "youtube",
        video_ref: "invalid",
      }),
      { params: Promise.resolve({ courseId }) },
    );

    expect(response.status).toBe(400);
    expect(supabase.auth.getUser).not.toHaveBeenCalled();
  });

  it("normalizes and saves a validated lesson for an assigned instructor", async () => {
    const { insert } = setup("instructor");

    const response = await POST(
      createRequest({
        type: "lesson.create",
        chapter_id: chapterId,
        title: " First lesson ",
        position: 1,
        video_provider: "youtube",
        video_ref: "https://youtu.be/M7lc1UVf-VE",
      }),
      { params: Promise.resolve({ courseId }) },
    );

    expect(response.status).toBe(201);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        course_id: courseId,
        chapter_id: chapterId,
        title: "First lesson",
        video_ref: "M7lc1UVf-VE",
      }),
    );
  });

  it("saves non-video lesson fields without fabricating a video source", async () => {
    const { insert } = setup("instructor");

    const response = await POST(
      createRequest({
        type: "lesson.create",
        chapter_id: chapterId,
        title: "Reading lesson",
        description: "A short introduction.",
        position: 1,
        lesson_type: "text",
        text_content: "A lesson body.",
      }),
      { params: Promise.resolve({ courseId }) },
    );

    expect(response.status).toBe(201);
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        lesson_type: "text",
        description: "A short introduction.",
        text_content: "A lesson body.",
        video_provider: null,
        video_ref: null,
      }),
    );
  });

  it("rejects assistants before running content mutations", async () => {
    const { supabase, insert } = setup("assistant");

    const response = await POST(
      createRequest({
        type: "lesson.create",
        chapter_id: chapterId,
        title: "First lesson",
        position: 1,
        video_provider: "youtube",
        video_ref: "M7lc1UVf-VE",
      }),
      { params: Promise.resolve({ courseId }) },
    );

    expect(response.status).toBe(403);
    expect(insert).not.toHaveBeenCalled();
    expect(supabase.rpc).toHaveBeenCalledOnce();
  });
});
