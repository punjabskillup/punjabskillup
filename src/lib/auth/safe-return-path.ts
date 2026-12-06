const NOTE_PATH_PATTERN = /^\/notes\/[0-9a-f-]{36}$/i;
const ALLOWED_RETURN_PATHS = new Set([
  "/dashboard",
  "/auth/reset-password",
  "/teach/apply",
]);

export function getSafeAuthReturnPath(path: string | null): string {
  if (path && (ALLOWED_RETURN_PATHS.has(path) || NOTE_PATH_PATTERN.test(path))) {
    return path;
  }
  return "/dashboard";
}
