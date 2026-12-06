import type { Metadata } from "next";
import { AuthExperience } from "@/components/auth-experience";
import { getSafeAuthReturnPath } from "@/lib/auth/safe-return-path";

export const metadata: Metadata = {
  title: "Sign in or create an account | PunjabSkillUp",
  robots: { index: false, follow: false },
};

type AuthPageProps = {
  searchParams: Promise<{ mode?: string; next?: string }>;
};

export default async function AuthPage({ searchParams }: AuthPageProps) {
  const params = await searchParams;
  const initialMode = params.mode === "signup" ? "signup" : "login";

  return (
    <AuthExperience
      initialMode={initialMode}
      returnTo={getSafeAuthReturnPath(params.next ?? null)}
    />
  );
}
