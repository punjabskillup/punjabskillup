const NOTE_PATH_PATTERN = /^\/notes\/[0-9a-f-]{36}$/i;
const COURSE_IDENTIFIER_PATTERN = "[a-z0-9]+(?:-[a-z0-9]+)*";
const COURSE_PATH_PATTERN = new RegExp(
  `^/courses/${COURSE_IDENTIFIER_PATTERN}$`,
  "i",
);
const LESSON_PATH_PATTERN = new RegExp(
  `^/courses/${COURSE_IDENTIFIER_PATTERN}/lectures/[0-9a-f-]{36}$`,
  "i",
);
const ALLOWED_RETURN_PATHS = new Set([
  "/dashboard",
  "/auth/reset-password",
  "/teach/apply",
]);

export function getSafeAuthReturnPath(path: string | null): string {
  if (
    path &&
    (ALLOWED_RETURN_PATHS.has(path) ||
      NOTE_PATH_PATTERN.test(path) ||
      COURSE_PATH_PATTERN.test(path) ||
      LESSON_PATH_PATTERN.test(path))
  ) {
    return path;
  }
  return "/dashboard";
}
