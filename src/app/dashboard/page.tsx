import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { getHighestRole } from "@/lib/auth/role-priority";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/");
  }

  const { data: roles, error: roleError } = await supabase.rpc("get_my_roles");
  if (roleError || !Array.isArray(roles)) {
    console.error("Could not load roles for dashboard redirect.", roleError);
    return (
      <main className="lms-role-access-message" role="alert">
        <h1>We couldn’t verify your account access</h1>
        <p>Please refresh this page or try again later.</p>
        <Link href="/auth">Return to sign in</Link>
      </main>
    );
  }

  const highestRole = getHighestRole(roles);
  if (highestRole === "admin") {
    redirect("/manage/courses");
  }
  if (highestRole === "instructor") {
    redirect("/instructor");
  }
  if (highestRole !== "student") {
    return (
      <main className="lms-role-access-message" role="alert">
        <h1>No learning role is assigned</h1>
        <p>Please contact support so your account access can be reviewed.</p>
      </main>
    );
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("contact_phone")
    .eq("id", user.id)
    .maybeSingle();

  if (error || !profile?.contact_phone?.trim()) {
    redirect("/user-info");
  }

  redirect("/explore");
}
