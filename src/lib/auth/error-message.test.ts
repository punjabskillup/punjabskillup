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

  it("uses a safe fallback for unknown provider errors", () => {
    expect(getAuthErrorMessage({ message: "private backend detail" })).toBe(
      "We couldn’t complete that request. Please try again.",
    );
  });
});
