"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { CatalogCourseCard } from "@/components/catalog-course-card";
import type { PublishedCourseCatalogEntry } from "@/lib/catalog";

type HomeCourse = {
  course: PublishedCourseCatalogEntry;
  thumbnailUrl: string | null;
};

const AUTOPLAY_INTERVAL_MS = 5000;

export function HomeCourseCarousel({ courses }: { courses: HomeCourse[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const pointerStartX = useRef<number | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => {
    if (
      courses.length < 2 ||
      paused ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % courses.length);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [courses.length, paused]);

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    pointerStartX.current = event.clientX;
  }

  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    if (pointerStartX.current === null) return;
    const delta = event.clientX - pointerStartX.current;
    pointerStartX.current = null;
    if (Math.abs(delta) < 45 || courses.length < 2) return;

    suppressClick.current = true;
    setActiveIndex((index) =>
      delta < 0
        ? (index + 1) % courses.length
        : (index - 1 + courses.length) % courses.length,
    );
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 350);
  }

  return (
    <div
      className="home-course-carousel-shell"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
    >
      <div
        className="home-course-carousel"
        role="region"
        aria-roledescription="carousel"
        aria-label="Featured courses"
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          pointerStartX.current = null;
        }}
        onClickCapture={(event) => {
          if (!suppressClick.current) return;
          event.preventDefault();
          event.stopPropagation();
          suppressClick.current = false;
        }}
      >
        <div
          className="home-course-carousel-track"
          style={{ transform: `translateX(-${activeIndex * 100}%)` }}
        >
          {courses.map(({ course, thumbnailUrl }) => (
            <div className="home-course-slide" key={course.id}>
              <div className="home-course-card-frame">
                <CatalogCourseCard course={course} thumbnailUrl={thumbnailUrl} />
              </div>
            </div>
          ))}
        </div>
      </div>
      {courses.length > 1 && (
        <div className="home-course-carousel-dots" aria-label="Choose a course">
          {courses.map(({ course }, index) => (
            <button
              aria-label={`Show course ${index + 1}: ${course.title}`}
              aria-current={activeIndex === index ? "true" : undefined}
              className={activeIndex === index ? "is-active" : ""}
              key={course.id}
              onClick={() => setActiveIndex(index)}
              type="button"
            />
          ))}
        </div>
      )}
    </div>
  );
}
