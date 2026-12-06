import { NextRequest, NextResponse } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consumeDailyAiRequest: vi.fn(),
  embedTexts: vi.fn(),
  requireEnrolledLecture: vi.fn(),
  streamGeminiText: vi.fn(),
  verifySameOrigin: vi.fn(),
}));

vi.mock("@/lib/ai/server", () => ({
  apiErrorResponse: vi.fn(),
  consumeDailyAiRequest: mocks.consumeDailyAiRequest,
  embedTexts: mocks.embedTexts,
  requireEnrolledLecture: mocks.requireEnrolledLecture,
  streamGeminiText: mocks.streamGeminiText,
  verifySameOrigin: mocks.verifySameOrigin,
}));

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: vi.fn(),
}));

import { POST } from "./route";

describe("AI ask enrollment guard", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("does not start AI work when the user cannot access the lecture", async () => {
    const lectureId = "00000000-0000-4000-8000-000000000001";
    mocks.verifySameOrigin.mockReturnValue(null);
    mocks.requireEnrolledLecture.mockResolvedValue({
      access: null,
      response: NextResponse.json({ error: "Forbidden" }, { status: 403 }),
    });
    const request = new NextRequest("http://localhost/api/ai/ask", {
      method: "POST",
      headers: {
        origin: "http://localhost",
        "content-type": "application/json",
      },
      body: JSON.stringify({ lecture_id: lectureId, question: "Explain this." }),
    });

    const response = await POST(request);

    expect(response.status).toBe(403);
    expect(mocks.requireEnrolledLecture).toHaveBeenCalledWith(lectureId);
    expect(mocks.consumeDailyAiRequest).not.toHaveBeenCalled();
    expect(mocks.embedTexts).not.toHaveBeenCalled();
    expect(mocks.streamGeminiText).not.toHaveBeenCalled();
  });
});
