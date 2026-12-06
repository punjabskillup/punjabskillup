import type { Metadata } from "next";
import { connection } from "next/server";
import { CatalogCourseCard } from "@/components/catalog-course-card";
import { CatalogError } from "@/components/catalog-error";
import { CatalogNavigation } from "@/components/catalog-navigation";
import WelcomeBanner from "@/components/WelcomeBanner";
import {
  createSignedThumbnailUrls,
  type PublishedCourseCatalogEntry,
} from "@/lib/catalog";
import { formatCoursePrice } from "@/lib/courses";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Explore courses | PunjabSkillUp",
  robots: { index: false },
};

export default async function ExplorePage() {
  await connection();
  const supabase = await createClient();
  const { data: courses, error } = await supabase.rpc(
    "get_published_course_catalog",
  );
  const catalogCourses = courses as PublishedCourseCatalogEntry[] | null;

  if (error) {
    console.error("Public course catalog load failed.", error.message);
    return (
      <>
        <CatalogNavigation activePage="explore" />
        <main className="learning-main">
          <section className="catalog-page explore-page" aria-labelledby="explore-heading">
            <WelcomeBanner />
            <PageHeading />
            <CatalogError />
          </section>
        </main>
      </>
    );
  }

  if (!catalogCourses?.length) {
    return (
      <>
        <CatalogNavigation activePage="explore" />
        <main className="learning-main">
          <section className="catalog-page explore-page" aria-labelledby="explore-heading">
            <WelcomeBanner />
            <PageHeading />
            <div className="catalog-empty">
              <h2>No courses yet</h2>
              <p>New courses are on the way. Please check back soon.</p>
            </div>
          </section>
        </main>
      </>
    );
  }

  const { urls, error: thumbnailError } = await createSignedThumbnailUrls(
    supabase,
    catalogCourses.map((course) => course.thumbnail_path),
  );

  if (thumbnailError) {
    return (
      <>
        <CatalogNavigation activePage="explore" />
        <main className="learning-main">
          <section className="catalog-page explore-page" aria-labelledby="explore-heading">
            <WelcomeBanner />
            <PageHeading />
            <CatalogError message="We couldn't load course thumbnails. Please refresh the page." />
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <CatalogNavigation activePage="explore" />
      <main className="learning-main">
        <section className="catalog-page explore-page" aria-labelledby="explore-heading">
          <WelcomeBanner />
          <PageHeading />
          <div className="catalog-course-grid">
            {catalogCourses.map((course, index) => (
              <CatalogCourseCard
                key={course.id}
                course={course}
                thumbnailUrl={course.thumbnail_url || urls[index] || null}
                priceLabel={formatCoursePrice(course.price_inr)}
              />
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

function PageHeading() {
  return (
    <header className="catalog-heading">
      <h1 id="explore-heading">Explore courses</h1>
      <p>Pick a course and start learning.</p>
    </header>
  );
}
