import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthFeedback } from "@/components/auth-feedback";
import { JsonLd } from "@/components/json-ld";
import { Navbar } from "@/components/navbar";
import { Hero } from "@/components/hero";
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
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (user && !error) {
    redirect("/explore");
  }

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
  const { urls: thumbnailUrls } = await createSignedThumbnailUrls(
    supabase,
    courses.map((course) => course.thumbnail_path),
  );

  return (
    <main>
      <Suspense fallback={null}>
        <AuthFeedback />
      </Suspense>
      {homeStructuredData.map((data) => (
        <JsonLd key={data["@type"]} data={data} />
      ))}
      <div className="home-hero-frame">
        <Navbar />
        <Hero />
      </div>
      <HomeSocialSection
        links={{
          instagram: "https://instagram.com/punjabskillup",
          youtube: "https://youtube.com/@punjabskillup",
          linkedin: "https://linkedin.com/company/punjabskillup",
        }}
      />
      <PopularCoursesSection
        courses={courses.map((course, index) => ({
          course,
          thumbnailUrl: thumbnailUrls[index] || null,
        }))}
      />
      <BenefitsSection />
      <StudySmarterSection />
      <TeachBand />
      <PublicFooter />
    </main>
  );
}
