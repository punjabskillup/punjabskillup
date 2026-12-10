import { describe, expect, it } from "vitest";
import { calculateCourseReadiness } from "./readiness";

const readyCourse = {
  title: "AI and ML",
  description: "Machine learning and real-world AI skills.",
  thumbnail_path: "courses/course-id/thumb.webp",
  thumbnail_url: null,
  price_inr: 0,
};

const threePublishedLessons = [
  { is_published: true },
  { is_published: true },
  { is_published: true },
];

describe("course review readiness", () => {
  it("requires details and price but treats thumbnail and lessons as optional", () => {
    expect(
      calculateCourseReadiness(readyCourse, threePublishedLessons),
    ).toEqual({
      details: true,
      thumbnail: true,
      price: true,
      lessons: true,
      publishedLessonCount: 3,
      completedCount: 2,
      isReady: true,
    });
  });

  it("keeps draft lessons informational without blocking publication", () => {
    const readiness = calculateCourseReadiness(readyCourse, [
      ...threePublishedLessons.slice(0, 2),
      { is_published: false },
      { is_published: false },
    ]);

    expect(readiness.publishedLessonCount).toBe(2);
    expect(readiness.lessons).toBe(false);
    expect(readiness.thumbnail).toBe(true);
    expect(readiness.isReady).toBe(true);
  });

  it("allows publishing with no thumbnail or lessons", () => {
    const readiness = calculateCourseReadiness(
      { ...readyCourse, thumbnail_path: null },
      [],
    );

    expect(readiness).toMatchObject({
      details: true,
      thumbnail: false,
      price: true,
      lessons: false,
      completedCount: 2,
      isReady: true,
    });
  });

  it("requires non-empty course details and a valid price", () => {
    const readiness = calculateCourseReadiness(
      {
        ...readyCourse,
        title: " ",
        description: "",
        thumbnail_path: null,
        price_inr: null,
      },
      threePublishedLessons,
    );

    expect(readiness).toMatchObject({
      details: false,
      thumbnail: false,
      price: false,
      isReady: false,
      completedCount: 0,
    });
  });
});
