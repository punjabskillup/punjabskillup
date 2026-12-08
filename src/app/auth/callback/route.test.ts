import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const { exchangeCodeForSession, verifyOtp } = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: vi.fn(() => ({
    auth: { exchangeCodeForSession, verifyOtp },
  })),
}));

import { GET } from "./route";

describe("Google auth callback", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllEnvs();
  });

  it("redirects a successfully exchanged session to the dashboard", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "local-test-key");
    exchangeCodeForSession.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });

    const response = await GET(
      new NextRequest("http://localhost/auth/callback?code=valid-code"),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/dashboard");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(exchangeCodeForSession).toHaveBeenCalledWith("valid-code");
  });

  it("verifies email confirmation links that use a token hash", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "local-test-key");
    verifyOtp.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });

    const response = await GET(
      new NextRequest(
        "http://localhost/auth/callback?token_hash=valid-token&type=email&next=%2Fdashboard",
      ),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/dashboard");
    expect(verifyOtp).toHaveBeenCalledWith({
      token_hash: "valid-token",
      type: "email",
    });
  });

  it("verifies password recovery links and returns to the reset form", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "local-test-key");
    verifyOtp.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });

    const response = await GET(
      new NextRequest(
        "http://localhost/auth/callback?token_hash=recovery-token&type=recovery&next=%2Fauth%2Freset-password",
      ),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost/auth/reset-password",
    );
    expect(verifyOtp).toHaveBeenCalledWith({
      token_hash: "recovery-token",
      type: "recovery",
    });
  });

  it("redirects an exchange failure to the callback error state", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "local-test-key");
    exchangeCodeForSession.mockResolvedValue({
      data: { session: null },
      error: { code: "invalid_grant", message: "Invalid code" },
    });
    vi.spyOn(console, "error").mockImplementation(() => undefined);

    const response = await GET(
      new NextRequest("http://localhost/auth/callback?code=invalid-code"),
    );

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost/?auth=callback-error&reason=exchange-failed",
    );
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("allows the password reset callback to return to the reset form", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "local-test-key");
    exchangeCodeForSession.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });

    const response = await GET(
      new NextRequest(
        "http://localhost/auth/callback?code=valid-code&next=%2Fauth%2Freset-password",
      ),
    );

    expect(response.headers.get("location")).toBe(
      "http://localhost/auth/reset-password",
    );
  });

  it("returns authenticated learners to the lesson they requested", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "local-test-key");
    exchangeCodeForSession.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });

    const response = await GET(
      new NextRequest(
        "http://localhost/auth/callback?code=valid-code&next=%2Fcourses%2Fintro-to-python-1234abcd%2Flectures%2F123e4567-e89b-12d3-a456-426614174000",
      ),
    );

    expect(response.headers.get("location")).toBe(
      "http://localhost/courses/intro-to-python-1234abcd/lectures/123e4567-e89b-12d3-a456-426614174000",
    );
  });

  it("rejects an untrusted callback destination", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "local-test-key");
    exchangeCodeForSession.mockResolvedValue({
      data: { session: { access_token: "test-token" } },
      error: null,
    });

    const response = await GET(
      new NextRequest(
        "http://localhost/auth/callback?code=valid-code&next=https%3A%2F%2Fexample.com",
      ),
    );

    expect(response.headers.get("location")).toBe("http://localhost/dashboard");
  });
});
