import { describe, expect, it } from "vitest";
import { getSafeAuthReturnPath } from "@/lib/auth/safe-return-path";

describe("auth callback return paths", () => {
  it.each([
    "/dashboard",
    "/auth/reset-password",
    "/teach/apply",
    "/notes/123e4567-e89b-12d3-a456-426614174000",
  ])("allows the internal path %s", (path) => {
    expect(getSafeAuthReturnPath(path)).toBe(path);
  });

  it.each([
    "https://example.com",
    "//example.com",
    "/manage/courses",
    "/notes/not-a-uuid",
  ])("rejects unsafe path %s", (path) => {
    expect(getSafeAuthReturnPath(path)).toBe("/dashboard");
  });
});
