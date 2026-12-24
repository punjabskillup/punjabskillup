import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthFeedback } from "@/components/auth-feedback";
import { JsonLd } from "@/components/json-ld";
import { Navbar } from "@/components/navbar";
import { Hero, type HeroCourseOutlineRow } from "@/components/hero";
import {
  BenefitsSection,
  HomeSocialSection,
  PopularCoursesSection,
  StudySmarterSection,
  TeachBand,
} from "@/components/home-sections";
import { PublicFooter } from "@/components/public-footer";
import { createClient } from "@/lib/supabase/server";
import {
  createSignedThumbnailUrls,
  type PublishedCourseCatalogEntry,
} from "@/lib/catalog";
import { absoluteUrl, publicMetadata } from "@/lib/seo";

const homeTitle = "PunjabSkillUp: Learn Skills Online with AI Study Help";
const homeDescription =
  "Learn practical skills online with PunjabSkillUp. Video courses in AI and web development, with an AI study helper in every lecture.";

export const dynamic = "force-dynamic";

export const metadata: Metadata = publicMetadata(homeTitle, homeDescription, "/");

const homeStructuredData = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "PunjabSkillUp",
    alternateName: ["Punjab Skill Up", "punjabskillup"],
    url: absoluteUrl("/"),
  },
  {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "PunjabSkillUp",
    url: absoluteUrl("/"),
    logo: absoluteUrl("/punjabskillup_logo.png"),
    description: homeDescription,
    // TODO: Add PunjabSkillUp's official social profile URLs here.
    sameAs: [],
  },
];

export default async function Home() {
  const supabase = await createClient();

  let courseData: PublishedCourseCatalogEntry[] = [];
  if (process.env.PLAYWRIGHT_TEST_MODE !== "1") {
    const { data, error: catalogError } = await supabase.rpc(
      "get_published_course_catalog",
    );
    if (catalogError) {
      console.error("Homepage course catalog load failed.", catalogError.message);
    } else {
      courseData = (data ?? []) as PublishedCourseCatalogEntry[];
    }
  }
  const courses = courseData.slice(0, 3);
  const featuredCourse = courseData[0] ?? null;
  const [thumbnailResult, outlineResult, instructorResult] = await Promise.all([
    createSignedThumbnailUrls(
      supabase,
      courses.map((course) => course.thumbnail_path),
    ),
    featuredCourse
      ? supabase.rpc("get_published_course_outline", { p_course_id: featuredCourse.id })
      : Promise.resolve({ data: null, error: null }),
    featuredCourse
      ? supabase.rpc("get_published_course_instructors", { p_course_id: featuredCourse.id })
      : Promise.resolve({ data: null, error: null }),
  ]);
  if (outlineResult.error) {
    console.error("Homepage featured course outline failed to load.", outlineResult.error.message);
  }
  if (instructorResult.error) {
    console.error("Homepage featured course instructor failed to load.", instructorResult.error.message);
  }
  const thumbnailUrls = thumbnailResult.urls;
  const featuredCoursePreview = featuredCourse
    ? {
        course: featuredCourse,
        outline: (outlineResult.data ?? []) as HeroCourseOutlineRow[],
        instructorName: instructorResult.data?.[0]?.full_name ?? null,
      }
    : null;

  return (
    <main className="home-page">
      <Suspense fallback={null}>
        <AuthFeedback />
      </Suspense>
      {homeStructuredData.map((data) => (
        <JsonLd key={data["@type"]} data={data} />
      ))}
      <div className="home-hero-frame">
        <Navbar />
        <Hero featuredCourse={featuredCoursePreview} />
      </div>
      <PopularCoursesSection
        courses={courses.map((course, index) => ({
          course,
          thumbnailUrl: thumbnailUrls[index] || null,
        }))}
      />
      <HomeSocialSection
        links={{
          instagram: "https://instagram.com/punjabskillup",
          youtube: "https://youtube.com/@punjabskillup",
          linkedin: "https://linkedin.com/company/punjabskillup",
        }}
      />
      <BenefitsSection />
      <StudySmarterSection />
      <TeachBand />
      <PublicFooter />
    </main>
  );
}
