import Image from "next/image";
import Link from "next/link";
import type { CourseWithLectures } from "@/lib/courses";
import { formatCoursePrice } from "@/lib/courses";

type CourseCardProps = {
  course: CourseWithLectures;
  href?: string;
  compact?: boolean;
  thumbnailUrl?: string | null;
};

export function CourseCard({ course, href, compact = false, thumbnailUrl = null }: CourseCardProps) {
  const courseHref = href ?? `/courses/${course.id}`;

  return (
    <article className={`course-card${compact ? " course-card-compact" : ""}`}>
      <Link className="course-card-link" href={courseHref}>
        <div className="course-card-art">
          <div
            className={`course-thumbnail${thumbnailUrl ? " has-thumbnail" : ""}`}
          >
            {thumbnailUrl ? (
              <Image
                className="course-thumbnail-image"
                src={thumbnailUrl}
                alt=""
                fill
                sizes="(max-width: 680px) 100vw, (max-width: 1024px) 50vw, 33vw"
                unoptimized
              />
            ) : (
              <span className="thumbnail-mark">
                <span />
                <span />
                <span />
              </span>
            )}
          </div>
          <span className="price-badge">{formatCoursePrice(course.price_inr)}</span>
        </div>
        <div className="course-card-copy">
          <h3>{course.title}</h3>
          <p>
            {course.lectures.length}{" "}
            {course.lectures.length === 1 ? "lecture" : "lectures"}
          </p>
        </div>
      </Link>
    </article>
  );
}
