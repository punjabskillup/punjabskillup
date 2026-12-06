import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));

import { GET } from "./route";

const lectureId = "00000000-0000-4000-8000-000000000131";
const videoId = "00000000-0000-4000-8000-000000000001";

function request() {
  return new NextRequest(`http://localhost/api/videos/${lectureId}/token`);
}

function setup({
  user = { id: "00000000-0000-4000-8000-000000000101" },
  rpcResult = {
    data: [{ id: lectureId, video_provider: "bunny", video_ref: videoId }],
    error: null,
  },
}: {
  user?: { id: string } | null;
  rpcResult?: {
    data: Array<{ id: string; video_provider: string; video_ref: string }> | null;
    error: { code?: string; message: string } | null;
  };
} = {}) {
  const rpc = vi.fn().mockResolvedValue(rpcResult);
  const from = vi.fn(() => {
    throw new Error("Video access must use the authorized content RPC.");
  });
  mocks.createClient.mockResolvedValue({
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: { user },
        error: null,
      }),
    },
    rpc,
    from,
  });
  return { rpc, from };
}

describe("Bunny playback token API", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("allows an authenticated free preview through the authorization RPC without requiring enrollment", async () => {
    const { rpc, from } = setup();
    vi.stubEnv("BUNNY_STREAM_LIBRARY_ID", "library-test");
    vi.stubEnv("BUNNY_STREAM_TOKEN_AUTH_KEY", "test-token-key");

    const response = await GET(request(), {
      params: Promise.resolve({ lectureId }),
    });

    expect(response.status).toBe(200);
    expect(rpc).toHaveBeenCalledWith("get_course_lesson_content", {
      p_lecture_id: lectureId,
    });
    expect(from).not.toHaveBeenCalled();
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("rejects locked lessons when the authorization RPC denies access", async () => {
    const { rpc, from } = setup({
      rpcResult: {
        data: null,
        error: { code: "42501", message: "Enrollment required" },
      },
    });

    const response = await GET(request(), {
      params: Promise.resolve({ lectureId }),
    });

    expect(response.status).toBe(403);
    expect(rpc).toHaveBeenCalledOnce();
    expect(from).not.toHaveBeenCalled();
  });
});
