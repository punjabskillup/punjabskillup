"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { GoogleSignInButton } from "@/components/google-sign-in-button";
import { createClient } from "@/lib/supabase/client";
import { getAuthErrorMessage } from "@/lib/auth/error-message";

export type AuthMode = "login" | "signup" | "forgot" | "reset" | "verify";

type AuthExperienceProps = {
  initialMode: AuthMode;
  returnTo: string;
};

export function AuthExperience({
  initialMode,
  returnTo,
}: AuthExperienceProps) {
  const router = useRouter();
  const [mode, setMode] = useState(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [verificationEmail, setVerificationEmail] = useState("");

  const title =
    mode === "signup"
      ? "Create your account"
      : mode === "forgot"
        ? "Forgot password?"
        : mode === "reset"
          ? "Choose a new password"
          : "Welcome back";
  const description =
    mode === "signup"
      ? "Start learning in a minute."
      : mode === "forgot"
        ? "Enter your email and we’ll send reset instructions."
        : mode === "reset"
          ? "Choose a new password for your account."
          : "Sign in to continue your courses.";

  function setAuthMode(nextMode: AuthMode) {
    setMode(nextMode);
    setErrorMessage("");
    setStatusMessage("");
  }

  function callbackUrl(path: string) {
    const url = new URL("/auth/callback", window.location.origin);
    url.searchParams.set("next", path);
    return url.toString();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");
    setIsLoading(true);

    try {
      const supabase = createClient();
      const normalizedEmail = email.trim();

      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: normalizedEmail,
          password,
        });
        if (error) throw error;
        router.replace(returnTo);
        router.refresh();
        return;
      }

      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: callbackUrl(returnTo),
          },
        });
        if (error) throw error;
        if (data.session) {
          router.replace(returnTo);
          router.refresh();
          return;
        }
        setVerificationEmail(normalizedEmail);
        setMode("verify");
        if (data.user?.identities?.length === 0) {
          await requestVerificationEmail(normalizedEmail);
          setStatusMessage(
            "If this account needs verification, a new confirmation email is on its way.",
          );
        }
        return;
      }

      if (mode === "forgot") {
        const { error } = await supabase.auth.resetPasswordForEmail(
          normalizedEmail,
          { redirectTo: callbackUrl("/auth/reset-password") },
        );
        if (error) throw error;
        setStatusMessage(
          "Reset request accepted. If email/password sign-in is enabled for this account, check your inbox and spam folder. If no email arrives, Supabase email delivery may need configuration. Google account passwords are managed by Google.",
        );
        return;
      }

      if (password !== confirmPassword) {
        setErrorMessage("Those passwords don’t match.");
        return;
      }

      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setPassword("");
      setConfirmPassword("");
      setMode("login");
      setStatusMessage("Your password was updated. Sign in with your new password.");
    } catch (error) {
      console.error("Email authentication request failed.", error);
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  async function requestVerificationEmail(emailAddress: string) {
    const supabase = createClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email: emailAddress,
      options: { emailRedirectTo: callbackUrl(returnTo) },
    });
    if (error) throw error;
  }

  async function resendVerificationEmail() {
    setErrorMessage("");
    setStatusMessage("");
    setIsLoading(true);

    try {
      await requestVerificationEmail(verificationEmail);
      setStatusMessage(
        "If the account needs verification, a new link will arrive shortly.",
      );
    } catch (error) {
      console.error("Verification email resend failed.", error);
      setErrorMessage(getAuthErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <main className="lms-auth-page">
      <section className="lms-auth-form-pane">
        <Link className="lms-auth-brand" href="/" aria-label="PunjabSkillUp home">
          Punjab<span>Skill</span>Up
        </Link>

        <div className="lms-auth-content">
          {mode === "verify" ? (
            <section className="lms-auth-verification" aria-live="polite">
              <h1>Check your email</h1>
              <p>
                If this address needs verification, a confirmation link is on its way
                to <strong>{verificationEmail}</strong>.
              </p>
              {errorMessage && (
                <p className="lms-auth-message is-error" role="alert">
                  {errorMessage}
                </p>
              )}
              {statusMessage && (
                <p className="lms-auth-message is-status" role="status">
                  {statusMessage}
                </p>
              )}
              <button
                className="lms-auth-secondary-action"
                type="button"
                onClick={resendVerificationEmail}
                disabled={isLoading}
              >
                {isLoading ? "Sending..." : "Resend verification email"}
              </button>
              <button
                className="lms-auth-text-action"
                type="button"
                onClick={() => setAuthMode("login")}
              >
                Back to sign in
              </button>
            </section>
          ) : (
            <>
              <header className="lms-auth-heading">
                <h1>{title}</h1>
                <p>{description}</p>
              </header>

              {(mode === "login" || mode === "signup") && (
                <div className="lms-auth-tabs" role="tablist" aria-label="Account access">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "login"}
                    onClick={() => setAuthMode("login")}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === "signup"}
                    onClick={() => setAuthMode("signup")}
                  >
                    Create account
                  </button>
                </div>
              )}

              <form className="lms-auth-form" onSubmit={handleSubmit}>
                {mode === "signup" && (
                  <label className="lms-auth-field">
                    <span>Full name</span>
                    <input
                      autoComplete="name"
                      maxLength={120}
                      name="name"
                      onChange={(event) => setFullName(event.target.value)}
                      placeholder="Your name"
                      required
                      value={fullName}
                    />
                  </label>
                )}

                {mode !== "reset" && (
                  <label className="lms-auth-field">
                    <span>Email</span>
                    <input
                      autoComplete="email"
                      name="email"
                      onChange={(event) => setEmail(event.target.value)}
                      placeholder="you@example.com"
                      required
                      type="email"
                      value={email}
                    />
                  </label>
                )}

                {(mode === "login" || mode === "signup" || mode === "reset") && (
                  <label className="lms-auth-field">
                    <span>{mode === "reset" ? "New password" : "Password"}</span>
                    <span className="lms-auth-password-wrap">
                      <input
                        autoComplete={mode === "login" ? "current-password" : "new-password"}
                        minLength={8}
                        name="password"
                        onChange={(event) => setPassword(event.target.value)}
                        placeholder={
                          mode === "login" ? "Your password" : "At least 8 characters"
                        }
                        required
                        type={showPassword ? "text" : "password"}
                        value={password}
                      />
                      <button
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        aria-pressed={showPassword}
                        className="lms-auth-password-toggle"
                        onClick={() => setShowPassword((shown) => !shown)}
                        type="button"
                      >
                        {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                      </button>
                    </span>
                  </label>
                )}

                {mode === "reset" && (
                  <label className="lms-auth-field">
                    <span>Confirm new password</span>
                    <input
                      autoComplete="new-password"
                      minLength={8}
                      name="confirm-password"
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      placeholder="Enter your new password again"
                      required
                      type={showPassword ? "text" : "password"}
                      value={confirmPassword}
                    />
                  </label>
                )}

                {mode === "login" && (
                  <div className="lms-auth-forgot-row">
                    <Link href="/auth/forgot-password">Forgot password?</Link>
                  </div>
                )}

                {mode === "signup" && (
                  <label className="lms-auth-terms">
                    <input
                      checked={termsAccepted}
                      onChange={(event) => setTermsAccepted(event.target.checked)}
                      required
                      type="checkbox"
                    />
                    <span>
                      I agree to the <Link href="/terms">Terms</Link> and{" "}
                      <Link href="/privacy">Privacy Policy</Link>
                    </span>
                  </label>
                )}

                {errorMessage && (
                  <p className="lms-auth-message is-error" role="alert">
                    {errorMessage}
                  </p>
                )}
                {statusMessage && (
                  <p className="lms-auth-message is-status" role="status">
                    {statusMessage}
                  </p>
                )}

                <button
                  className="lms-auth-submit"
                  disabled={isLoading}
                  type="submit"
                >
                  {isLoading
                    ? "Please wait..."
                    : mode === "signup"
                      ? "Create account"
                      : mode === "forgot"
                        ? "Send reset link"
                        : mode === "reset"
                          ? "Update password"
                          : "Sign in"}
                </button>
              </form>

              {mode === "login" || mode === "signup" ? (
                <div className="lms-auth-alternative">
                  <span>or</span>
                  <GoogleSignInButton
                    returnTo={returnTo}
                    variant="google"
                  />
                </div>
              ) : (
                <button
                  className="lms-auth-text-action"
                  type="button"
                  onClick={() => setAuthMode("login")}
                >
                  Back to sign in
                </button>
              )}
            </>
          )}
        </div>
      </section>

      <aside className="lms-auth-aside" aria-label="Learning with PunjabSkillUp">
        <div className="lms-auth-aside-copy">
          <h2>
            Learn skills that <span>matter</span>
          </h2>
          <p>Pick up where you left off, or start something new.</p>
        </div>
        <svg
          className="lms-auth-growth"
          viewBox="0 0 480 240"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M12 222L142 145L274 197L432 40"
            stroke="url(#growth-gradient)"
            strokeWidth="24"
            strokeLinecap="square"
            strokeLinejoin="round"
          />
          <path
            d="M365 40H432V107"
            stroke="#D91A2A"
            strokeWidth="24"
            strokeLinecap="square"
            strokeLinejoin="round"
          />
          <defs>
            <linearGradient id="growth-gradient" x1="30" y1="220" x2="430" y2="40">
              <stop stopColor="#D91A2A" stopOpacity=".12" />
              <stop offset="1" stopColor="#D91A2A" />
            </linearGradient>
          </defs>
        </svg>
      </aside>
    </main>
  );
}
