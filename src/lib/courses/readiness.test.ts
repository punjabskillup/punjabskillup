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
  it("counts required fields and published lessons from persisted values", () => {
    expect(
      calculateCourseReadiness(readyCourse, threePublishedLessons),
    ).toEqual({
      details: true,
      thumbnail: true,
      price: true,
      lessons: true,
      publishedLessonCount: 3,
      completedCount: 4,
      isReady: true,
    });
  });

  it("does not count draft lessons toward the three-lesson minimum", () => {
    const readiness = calculateCourseReadiness(readyCourse, [
      ...threePublishedLessons.slice(0, 2),
      { is_published: false },
      { is_published: false },
    ]);

    expect(readiness.publishedLessonCount).toBe(2);
    expect(readiness.lessons).toBe(false);
    expect(readiness.isReady).toBe(false);
  });

  it("requires non-empty course details, a thumbnail, and a valid price", () => {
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
      completedCount: 1,
    });
  });
});
