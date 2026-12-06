export type PrimaryRole = "admin" | "instructor" | "student";

export function getHighestRole(roles: readonly string[]): PrimaryRole | null {
  if (roles.includes("admin")) return "admin";
  if (roles.includes("instructor")) return "instructor";
  if (roles.includes("student")) return "student";
  return null;
}
