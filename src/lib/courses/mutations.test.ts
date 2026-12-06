import { describe, expect, it } from "vitest";
import { courseCreateSchema, courseMutationSchema } from "./mutations";

const chapterId = "00000000-0000-4000-8000-000000000001";

describe("course mutation validation", () => {
  it("trims course fields and applies safe create defaults", () => {
    expect(
      courseCreateSchema.parse({
        title: "  Punjabi Skills  ",
      }),
    ).toEqual({
      title: "Punjabi Skills",
      description: "",
      price_inr: 0,
    });
  });

  it("rejects fractional course prices", () => {
    expect(
      courseCreateSchema.safeParse({
        title: "Punjabi Skills",
        price_inr: 10.5,
      }).success,
    ).toBe(false);
  });

  it("accepts valid YouTube and Bunny lesson references", () => {
    const youtubeResult = courseMutationSchema.safeParse({
      type: "lesson.create",
      chapter_id: chapterId,
      title: "YouTube lesson",
      position: 1,
      video_provider: "youtube",
      video_ref: "M7lc1UVf-VE",
    });
    const bunnyResult = courseMutationSchema.safeParse({
      type: "lesson.create",
      chapter_id: chapterId,
      title: "Bunny lesson",
      position: 2,
      video_provider: "bunny",
      video_ref: chapterId,
    });

    expect(youtubeResult.success).toBe(true);
    expect(bunnyResult.success).toBe(true);
  });

  it("supports all five v1 lesson types", () => {
    const lessonVariants = [
      {
        lesson_type: "video",
        video_provider: "youtube",
        video_ref: "M7lc1UVf-VE",
      },
      {
        lesson_type: "text",
        text_content: "Read this lesson.",
      },
      { lesson_type: "quiz" },
      { lesson_type: "assignment" },
      {
        lesson_type: "material",
        material_url: "https://example.test/worksheet.pdf",
      },
    ];

    for (const lesson of lessonVariants) {
      expect(
        courseMutationSchema.safeParse({
          type: "lesson.create",
          chapter_id: chapterId,
          title: "Lesson",
          position: 1,
          ...lesson,
        }).success,
      ).toBe(true);
    }
  });

  it("rejects unsafe material URLs", () => {
    expect(
      courseMutationSchema.safeParse({
        type: "lesson.create",
        chapter_id: chapterId,
        title: "Material",
        position: 1,
        lesson_type: "material",
        material_url: "javascript:alert(1)",
      }).success,
    ).toBe(false);
  });

  it("rejects video references that do not match their provider", () => {
    expect(
      courseMutationSchema.safeParse({
        type: "lesson.create",
        chapter_id: chapterId,
        title: "Invalid lesson",
        position: 1,
        video_provider: "youtube",
        video_ref: "invalid",
      }).success,
    ).toBe(false);
  });

  it("rejects duplicate IDs in a reorder request", () => {
    expect(
      courseMutationSchema.safeParse({
        type: "chapter.reorder",
        chapter_ids: [chapterId, chapterId],
      }).success,
    ).toBe(false);
  });

  it("rejects empty course updates", () => {
    expect(
      courseMutationSchema.safeParse({
        type: "course.update",
      }).success,
    ).toBe(false);
  });
});
