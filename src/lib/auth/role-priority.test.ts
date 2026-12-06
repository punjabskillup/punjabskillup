import { describe, expect, it } from "vitest";
import { getHighestRole } from "@/lib/auth/role-priority";

describe("role redirect priority", () => {
  it("prefers admin over instructor and student", () => {
    expect(getHighestRole(["student", "instructor", "admin"])).toBe("admin");
  });

  it("prefers instructor over student", () => {
    expect(getHighestRole(["student", "instructor"])).toBe("instructor");
  });

  it("returns null when the user has no recognized role", () => {
    expect(getHighestRole(["legacy-role"])).toBeNull();
  });
});
