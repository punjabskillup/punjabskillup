export function isAuthSessionMissingError(
  error: { name?: string } | null,
): boolean {
  return error?.name === "AuthSessionMissingError";
}
