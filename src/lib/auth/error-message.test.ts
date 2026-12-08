import { describe, expect, it } from "vitest";
import { getAuthErrorMessage } from "@/lib/auth/error-message";

describe("authentication error messages", () => {
  it("explains invalid credentials without exposing provider details", () => {
    expect(getAuthErrorMessage({ code: "invalid_credentials" })).toContain(
      "email and password",
    );
  });

  it("explains provider rate limiting", () => {
    expect(getAuthErrorMessage({ status: 429 })).toContain("Too many attempts");
  });

  it("explains when Supabase blocks email delivery", () => {
    expect(getAuthErrorMessage({ code: "email_not_authorized" })).toContain(
      "Configure custom SMTP",
    );
  });

  it("explains when email/password auth is disabled", () => {
    expect(getAuthErrorMessage({ code: "provider_disabled" })).toContain(
      "Email/password sign-in is disabled",
    );
  });

  it("uses a safe fallback for unknown provider errors", () => {
    expect(getAuthErrorMessage({ message: "private backend detail" })).toBe(
      "We couldn’t complete that request. Please try again.",
    );
  });
});
