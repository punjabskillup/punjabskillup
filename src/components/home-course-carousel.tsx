"use client";

import { useRef, useState, type UIEvent } from "react";
import { CatalogCourseCard } from "@/components/catalog-course-card";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";

type HomeCourse = {
  course: PublishedCourseCatalogEntry;
  thumbnailUrl: string | null;
};

export function HomeCourseCarousel({ courses }: { courses: HomeCourse[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  function updateActiveSlide(event: UIEvent<HTMLDivElement>) {
    const track = event.currentTarget;
    const slides = Array.from(track.children) as HTMLElement[];
    let closestIndex = 0;
    let closestDistance = Number.POSITIVE_INFINITY;

    slides.forEach((slide, index) => {
      const distance = Math.abs(slide.offsetLeft - track.scrollLeft);
      if (distance < closestDistance) {
        closestDistance = distance;
        closestIndex = index;
      }
    });

    setActiveIndex(closestIndex);
  }

  function goToSlide(index: number) {
    const track = trackRef.current;
    const slide = track?.children[index] as HTMLElement | undefined;
    if (!track || !slide) return;
    track.scrollTo({ left: slide.offsetLeft, behavior: "smooth" });
    setActiveIndex(index);
  }

  return (
    <>
      <div
        className="home-course-carousel"
        ref={trackRef}
        onScroll={updateActiveSlide}
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured courses"
      >
        {courses.map(({ course, thumbnailUrl }) => (
          <div className="home-course-slide" key={course.id}>
            <CatalogCourseCard course={course} thumbnailUrl={thumbnailUrl} />
          </div>
        ))}
      </div>
      {courses.length > 1 && (
        <div className="home-course-carousel-dots" aria-label="Choose a course">
          {courses.map(({ course }, index) => (
            <button
              aria-label={`Show course ${index + 1}: ${course.title}`}
              aria-current={activeIndex === index ? "true" : undefined}
              className={activeIndex === index ? "is-active" : ""}
              key={course.id}
              onClick={() => goToSlide(index)}
              type="button"
            />
          ))}
        </div>
      )}
    </>
  );
}
