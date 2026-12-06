type AuthErrorShape = {
  code?: unknown;
  status?: unknown;
};

export function getAuthErrorMessage(error: unknown): string {
  if (typeof error !== "object" || error === null) {
    return "We couldn’t complete that request. Please try again.";
  }

  const { code, status } = error as AuthErrorShape;
  const errorCode = typeof code === "string" ? code.toLowerCase() : "";

  if (status === 429 || errorCode.includes("rate_limit")) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (errorCode === "invalid_credentials") {
    return "That email and password don’t match. Check them and try again.";
  }
  if (errorCode === "email_not_confirmed") {
    return "Please verify your email before signing in.";
  }
  if (errorCode === "weak_password") {
    return "Choose a stronger password and try again.";
  }

  return "We couldn’t complete that request. Please try again.";
}
