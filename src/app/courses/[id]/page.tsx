import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import { CourseLandingExperience } from "@/components/course-public-experience";
import { JsonLd } from "@/components/json-ld";
import { isAuthSessionMissingError } from "@/lib/auth/session";
import { createSignedThumbnailUrls } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: courseRows } = await supabase.rpc("get_published_course_detail", {
    p_identifier: id,
  });
  const course = courseRows?.[0];
  if (!course) return { title: "Course | Punjab Skillup", robots: { index: false } };
  return {
    title: `${course.title} | Punjab Skillup`,
    description: course.description,
    robots: { index: true, follow: true },
    alternates: { canonical: absoluteUrl(`/courses/${course.slug}`) },
  };
}

export default function CoursePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="learning-main" aria-live="polite">
          <p className="learning-loading">Loading course...</p>
        </main>
      }
    >
      <CourseContent params={params} />
    </Suspense>
  );
}

async function CourseContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id: identifier } = await params;
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError && !isAuthSessionMissingError(authError)) {
    return <CourseError message="We couldn't verify your sign-in. Please refresh the page." />;
  }

  const { data: courseRows, error: courseError } = await supabase.rpc(
    "get_published_course_detail",
    { p_identifier: identifier },
  );
  if (courseError) {
    console.error("Could not load published course details.", courseError.message);
    return <CourseError message="We couldn't load this course. Please refresh the page and try again." />;
  }

  const course = courseRows?.[0];
  if (!course) notFound();

  const [
    { data: outline, error: outlineError },
    { data: instructors, error: instructorsError },
    { urls, error: thumbnailError },
    enrollmentResult,
    profileResult,
    liveClassesResult,
  ] = await Promise.all([
    supabase.rpc("get_published_course_outline", { p_course_id: course.id }),
    supabase.rpc("get_published_course_instructors", { p_course_id: course.id }),
    createSignedThumbnailUrls(supabase, [course.thumbnail_path]),
    user
      ? supabase
          .from("enrollments")
          .select("course_id")
          .eq("user_id", user.id)
          .eq("course_id", course.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    user
      ? supabase
          .from("profiles")
          .select("full_name,contact_phone")
          .eq("id", user.id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
    supabase.rpc("get_published_course_live_classes", {
      p_course_id: course.id,
    }),
  ]);

  if (
    outlineError ||
    instructorsError ||
    thumbnailError ||
    enrollmentResult.error ||
    profileResult.error
  ) {
    console.error(
      "Could not load course page data.",
      outlineError?.message,
      instructorsError?.message,
      thumbnailError,
      enrollmentResult.error?.message,
      profileResult.error?.message,
    );
    return <CourseError message="We couldn't load this course. Please refresh the page and try again." />;
  }
  if (liveClassesResult.error) {
    console.error(
      "Could not load the published course live-class timeline.",
      liveClassesResult.error.message,
    );
  }

  const profileName =
    typeof profileResult.data?.full_name === "string"
      ? profileResult.data.full_name.trim()
      : "";
  const metadataName =
    user?.user_metadata.full_name ?? user?.user_metadata.name;
  const learnerName =
    profileName ||
    (typeof metadataName === "string" ? metadataName.trim() : "");
  const thumbnailUrl = urls[0] || null;

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Course",
          name: course.title,
          description: course.description,
          url: absoluteUrl(`/courses/${course.slug}`),
          provider: {
            "@type": "Organization",
            name: "PunjabSkillUp",
            url: absoluteUrl("/"),
          },
          hasCourseInstance: {
            "@type": "CourseInstance",
            courseMode: "online",
            ...(course.price_inr > 0
              ? {
                  offers: {
                    "@type": "Offer",
                    price: course.price_inr,
                    priceCurrency: "INR",
                    url: absoluteUrl(`/courses/${course.slug}`),
                  },
                }
              : {}),
          },
        }}
      />
      <CourseLandingExperience
        course={course}
        outline={outline ?? []}
        instructors={instructors ?? []}
        thumbnailUrl={thumbnailUrl}
        signedIn={Boolean(user && !isAuthSessionMissingError(authError))}
        enrolled={Boolean(enrollmentResult.data)}
        learnerName={learnerName}
        learnerEmail={user?.email ?? ""}
        learnerPhone={profileResult.data?.contact_phone ?? ""}
        liveClasses={liveClassesResult.error ? [] : liveClassesResult.data ?? []}
        liveClassesError={Boolean(liveClassesResult.error)}
      />
    </>
  );
}

function CourseError({ message }: { message: string }) {
  return (
    <main className="learning-main">
      <div className="catalog-error" role="alert">
        {message}
      </div>
    </main>
  );
}
