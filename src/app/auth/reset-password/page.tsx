import type { Metadata } from "next";
import { AuthExperience } from "@/components/auth-experience";

export const metadata: Metadata = {
  title: "Choose a new password | PunjabSkillUp",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return <AuthExperience initialMode="reset" returnTo="/dashboard" />;
}
