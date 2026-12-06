import { describe, expect, it } from "vitest";
import { isAuthSessionMissingError } from "./session";

describe("isAuthSessionMissingError", () => {
  it("recognizes a missing Supabase auth session", () => {
    expect(
      isAuthSessionMissingError({ name: "AuthSessionMissingError" }),
    ).toBe(true);
  });

  it("does not treat other auth errors as a signed-out visitor", () => {
    expect(isAuthSessionMissingError({ name: "AuthApiError" })).toBe(false);
    expect(isAuthSessionMissingError(null)).toBe(false);
  });
});
