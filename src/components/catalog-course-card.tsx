import Link from "next/link";
import { Clock3, Monitor } from "lucide-react";
import { CatalogThumbnail } from "@/components/catalog-thumbnail";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";

export function CatalogCourseCard({
  course,
  thumbnailUrl,
}: {
  course: PublishedCourseCatalogEntry;
  thumbnailUrl: string | null;
}) {
  return (
    <Link className="catalog-course-card" href={`/courses/${course.slug}`}>
      <CatalogThumbnail src={thumbnailUrl} title={course.title} />
      <div className="catalog-course-copy">
        <h2>{course.title}</h2>
        <div className="catalog-course-meta">
          {course.duration_label && (
            <span><Clock3 aria-hidden="true" />{course.duration_label}</span>
          )}
          {course.medium && (
            <span><Monitor aria-hidden="true" />{course.medium}</span>
          )}
        </div>
        {course.batch_start_date && (
          <p className="catalog-course-start">
            Batch starts on{" "}
            <strong>
              {new Intl.DateTimeFormat("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                timeZone: "UTC",
              }).format(new Date(`${course.batch_start_date}T00:00:00Z`))}
            </strong>
          </p>
        )}
      </div>
    </Link>
  );
}
