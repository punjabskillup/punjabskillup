import { createServerClient } from "@supabase/ssr";
import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseConfig } from "@/lib/supabase/config";
import { getSafeAuthReturnPath } from "@/lib/auth/safe-return-path";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const tokenHash = request.nextUrl.searchParams.get("token_hash");
  const otpType = request.nextUrl.searchParams.get("type");
  const nextPath = getSafeAuthReturnPath(
    request.nextUrl.searchParams.get("next"),
  );

  if (!code && !tokenHash) {
    return NextResponse.redirect(new URL("/?auth=missing-code", request.url));
  }

  const { url, anonKey } = getSupabaseConfig();
  const response = NextResponse.redirect(new URL(nextPath, request.url));
  response.headers.set("Cache-Control", "no-store");

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { data, error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({
        token_hash: tokenHash!,
        type: (otpType || "email") as EmailOtpType,
      });

  if (error || !data.session) {
    console.error("OAuth callback code exchange failed.", {
      code: error?.code,
      name: error?.name,
      message: error?.message,
    });
    const errorMessage = error?.message.toLowerCase() ?? "";
    const reason = error?.code?.toLowerCase().includes("flow_state")
      ? "missing-verifier"
      : error?.code?.toLowerCase().includes("code_verifier") ||
          errorMessage.includes("code verifier")
        ? "invalid-verifier"
        : errorMessage.includes("fetch failed")
          ? "supabase-unreachable"
          : "exchange-failed";
    const errorResponse = NextResponse.redirect(
      new URL(`/?auth=callback-error&reason=${reason}`, request.url),
    );
    errorResponse.headers.set("Cache-Control", "no-store");
    return errorResponse;
  }

  return response;
}
