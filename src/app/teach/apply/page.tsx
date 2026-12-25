import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { InstructorApplicationForm } from "@/components/instructor-application-form";
import { PublicPageShell } from "@/components/public-page-shell";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Apply to teach | PunjabSkillUp",
  robots: { index: false, follow: false },
};

export default async function InstructorApplicationPage() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (!user && authError && authError.name !== "AuthSessionMissingError") {
    console.error("Could not verify instructor applicant.", authError);
  }

  const { data: roles, error: roleError } = user
    ? await supabase.rpc("get_my_roles")
    : { data: [], error: null };
  if (roleError || !Array.isArray(roles)) {
    console.error("Could not load roles for instructor applicant.", roleError);
    return (
      <PublicPageShell>
        <section className="lms-application-page">
          <div className="lms-application-card" role="alert">
            <h1>We couldn’t check your account</h1>
            <p>Please refresh this page or try again later.</p>
          </div>
        </section>
      </PublicPageShell>
    );
  }

  if (roles.includes("admin")) {
    redirect("/manage/courses");
  }

  if (roles.includes("instructor")) {
    return (
      <PublicPageShell>
        <section className="lms-application-page">
          <div className="lms-application-card">
            <h1>Your instructor access is active</h1>
            <p>Your instructor role has been approved.</p>
            <Link className="lms-application-link" href="/instructor">
              Open instructor workspace
            </Link>
          </div>
        </section>
      </PublicPageShell>
    );
  }

  const { data: application, error: applicationError } = user
    ? await supabase
        .from("instructor_applications")
        .select("status,reviewer_notes")
        .eq("applicant_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle()
    : { data: null, error: null };

  if (applicationError) {
    console.error("Could not load instructor application.", applicationError);
    return (
      <PublicPageShell>
        <section className="lms-application-page">
          <div className="lms-application-card" role="alert">
            <h1>We couldn’t load your application</h1>
            <p>Please refresh this page or try again later.</p>
          </div>
        </section>
      </PublicPageShell>
    );
  }

  return (
    <PublicPageShell>
      <section className="lms-application-page">
        <div className="lms-application-card">
          <Link className="lms-application-back" href="/teach">
            ← Teach on PunjabSkillUp
          </Link>
          {application?.status === "pending" ? (
            <div className="lms-application-status" role="status">
              <h1>Application under review</h1>
              <p>Your request is in the review queue. We’ll update your account when it’s reviewed.</p>
            </div>
          ) : (
            <>
              <header>
                <span className="lms-application-eyebrow">INSTRUCTOR APPLICATION</span>
                <h1>Share what you know</h1>
                <p>Tell us what you’d like to teach and the experience you’ll bring to learners.</p>
              </header>
              {application?.status === "rejected" && (
                <p className="lms-application-review-note">
                  Your previous application wasn’t approved. You can update your details and apply again.
                  {application.reviewer_notes ? ` Review note: ${application.reviewer_notes}` : ""}
                </p>
              )}
              <InstructorApplicationForm
                applicantId={user?.id ?? null}
                initialEmail={user?.email ?? ""}
                initialName={String(user?.user_metadata?.full_name ?? user?.user_metadata?.name ?? "")}
              />
            </>
          )}
        </div>
      </section>
    </PublicPageShell>
  );
}
