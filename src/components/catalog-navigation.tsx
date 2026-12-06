import { connection } from "next/server";
import { LearningNavigation } from "@/components/learning-navigation";
import { PublicCourseHeader } from "@/components/course-public-experience";
import { isAuthSessionMissingError } from "@/lib/auth/session";
import { createClient } from "@/lib/supabase/server";

export async function CatalogNavigation({
  activePage,
}: {
  activePage: "explore" | "free-lectures";
}) {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error && !isAuthSessionMissingError(error)) {
    console.error("Could not verify catalog navigation user.", error.message);
    return (
      <>
        <PublicCourseHeader activePage={activePage} />
        <p className="navbar-auth-error" role="alert">
          Your account status could not be verified. You can continue browsing as a guest.
        </p>
      </>
    );
  }
  if (!user) return <PublicCourseHeader activePage={activePage} />;

  const metadataName = user.user_metadata.full_name ?? user.user_metadata.name;
  const name =
    (typeof metadataName === "string" ? metadataName.trim() : "") ||
    user.email ||
    "Learner";
  return <LearningNavigation name={name} />;
}
