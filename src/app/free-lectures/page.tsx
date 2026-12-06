import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { CatalogError } from "@/components/catalog-error";
import { CatalogNavigation } from "@/components/catalog-navigation";
import { CatalogThumbnail } from "@/components/catalog-thumbnail";
import {
  createSignedThumbnailUrls,
  type PublishedFreeLectureEntry,
} from "@/lib/catalog";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Free lectures | PunjabSkillUp",
  robots: { index: false },
};

export default async function FreeLecturesPage() {
  await connection();
  const supabase = await createClient();
  const { data: lectures, error } = await supabase.rpc(
    "get_published_free_lectures",
  );
  const freeLectures = lectures as PublishedFreeLectureEntry[] | null;

  if (error) {
    console.error("Public free lecture catalog load failed.", error.message);
    return (
      <>
        <CatalogNavigation activePage="free-lectures" />
        <main className="learning-main">
          <section className="catalog-page" aria-labelledby="free-lectures-heading">
            <PageHeading />
            <CatalogError />
          </section>
        </main>
      </>
    );
  }

  if (!freeLectures?.length) {
    return (
      <>
        <CatalogNavigation activePage="free-lectures" />
        <main className="learning-main">
          <section className="catalog-page" aria-labelledby="free-lectures-heading">
            <PageHeading />
            <div className="catalog-empty">
              <h2>Free lectures are coming soon.</h2>
              <p>Free lessons from published courses will appear here.</p>
            </div>
          </section>
        </main>
      </>
    );
  }

  const { urls, error: thumbnailError } = await createSignedThumbnailUrls(
    supabase,
    freeLectures.map((lecture) => lecture.thumbnail_path),
  );
  if (thumbnailError) {
    return (
      <>
        <CatalogNavigation activePage="free-lectures" />
        <main className="learning-main">
          <section className="catalog-page" aria-labelledby="free-lectures-heading">
            <PageHeading />
            <CatalogError message="We couldn't load lecture thumbnails. Please refresh the page." />
          </section>
        </main>
      </>
    );
  }

  return (
    <>
      <CatalogNavigation activePage="free-lectures" />
      <main className="learning-main">
        <section className="catalog-page" aria-labelledby="free-lectures-heading">
          <PageHeading />
          <div className="free-lecture-grid">
            {freeLectures.map((lecture, index) => (
              <Link
                className="free-lecture-card"
                href={`/courses/${lecture.course_id}/lectures/${lecture.id}`}
                key={lecture.id}
              >
                <CatalogThumbnail
                  src={lecture.thumbnail_url || urls[index] || null}
                  title={lecture.course_title}
                  className="free-lecture-thumbnail"
                />
                <div className="free-lecture-copy">
                  <h2>{lecture.title}</h2>
                  <p>{lecture.course_title}</p>
                  <span>{formatDuration(lecture.duration_seconds)}</span>
                  <span>Preview lesson · sign-in required</span>
                </div>
              </Link>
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
      <h1 id="free-lectures-heading">Free lectures</h1>
      <p>Learn something new with a free lecture.</p>
    </header>
  );
}

function formatDuration(seconds: number | null) {
  if (seconds === null) return "Duration not available";
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  return hours > 0 ? `${hours} hr ${minutes} min` : `${minutes} min`;
}
