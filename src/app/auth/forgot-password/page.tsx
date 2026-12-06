import type { Metadata } from "next";
import { AuthExperience } from "@/components/auth-experience";

export const metadata: Metadata = {
  title: "Reset your password | PunjabSkillUp",
  robots: { index: false, follow: false },
};

export default function ForgotPasswordPage() {
  return <AuthExperience initialMode="forgot" returnTo="/dashboard" />;
}
