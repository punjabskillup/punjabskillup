import { z } from "zod";
import { getBunnyVideoId, getYouTubeVideoId } from "@/lib/courses";

const uuidSchema = z.string().uuid();
const positionSchema = z.number().int().min(1).max(100_000);
const courseTitleSchema = z.string().trim().min(1).max(120);
const chapterTitleSchema = z.string().trim().min(1).max(160);
const descriptionSchema = z.string().trim().max(2000);
const lessonTypeSchema = z.enum([
  "video",
  "text",
  "quiz",
  "assignment",
  "material",
]);
const thumbnailUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .url()
  .refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  });
const materialUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .url()
  .refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === "https:" || protocol === "http:";
  });

export const courseCreateSchema = z
  .object({
    title: courseTitleSchema,
    description: descriptionSchema.default(""),
    price_inr: z.number().int().min(0).max(1_000_000_000).default(0),
    thumbnail_url: z.union([thumbnailUrlSchema, z.null()]).optional(),
  })
  .strict();

const lessonFields = {
  chapter_id: uuidSchema,
  title: courseTitleSchema,
  description: descriptionSchema.optional(),
  position: positionSchema,
  lesson_type: lessonTypeSchema.default("video"),
  video_provider: z.enum(["youtube", "bunny"]).nullable().optional(),
  video_ref: z.string().trim().max(2048).nullable().optional(),
  text_content: z.string().max(50_000).optional(),
  material_url: materialUrlSchema.nullable().optional(),
  is_free: z.boolean().optional(),
  is_published: z.boolean().optional(),
};

function validateLesson(
  lesson: {
    lesson_type?: "video" | "text" | "quiz" | "assignment" | "material";
    video_provider?: "youtube" | "bunny" | null;
    video_ref?: string | null;
    text_content?: string;
    material_url?: string | null;
  },
  context: z.RefinementCtx,
) {
  const lessonType = lesson.lesson_type ?? "video";
  if (lessonType === "video") {
    if (!lesson.video_provider || !lesson.video_ref) {
      context.addIssue({
        code: "custom",
        message: "Add a video provider and reference for this video lesson.",
        path: ["video_ref"],
      });
      return;
    }

    const videoId =
      lesson.video_provider === "bunny"
        ? getBunnyVideoId(lesson.video_ref)
        : getYouTubeVideoId(lesson.video_ref);
    if (videoId) return;
    context.addIssue({
      code: "custom",
      message: "Enter a valid video ID or URL for the selected provider.",
      path: ["video_ref"],
    });
    return;
  }

  if (lesson.video_provider != null || lesson.video_ref != null) {
    context.addIssue({
      code: "custom",
      message: "Only video lessons can include a video source.",
      path: ["video_ref"],
    });
  }
  if (lessonType !== "text" && lesson.text_content !== undefined) {
    context.addIssue({
      code: "custom",
      message: "Only text lessons can include text content.",
      path: ["text_content"],
    });
  }
  if (lessonType !== "material" && lesson.material_url != null) {
    context.addIssue({
      code: "custom",
      message: "Only material lessons can include a material link.",
      path: ["material_url"],
    });
  }
}

const nonEmptyOrderSchema = z
  .array(uuidSchema)
  .min(1)
  .max(500)
  .refine((ids) => new Set(ids).size === ids.length);

const courseUpdateSchema = z
  .object({
    type: z.literal("course.update"),
    title: courseTitleSchema.optional(),
    description: descriptionSchema.optional(),
    thumbnail_url: z.union([thumbnailUrlSchema, z.null()]).optional(),
    price_inr: z.number().int().min(0).max(1_000_000_000).optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.title !== undefined ||
      value.description !== undefined ||
      value.thumbnail_url !== undefined ||
      value.price_inr !== undefined,
  );

export const courseMutationSchema = z.discriminatedUnion("type", [
  z
    .object({
      type: z.literal("chapter.create"),
      title: chapterTitleSchema,
      description: descriptionSchema.optional(),
      position: positionSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("chapter.update"),
      chapter_id: uuidSchema,
      title: chapterTitleSchema.optional(),
      description: descriptionSchema.optional(),
    })
    .strict()
    .refine(
      (value) => value.title !== undefined || value.description !== undefined,
    ),
  z
    .object({
      type: z.literal("chapter.delete"),
      chapter_id: uuidSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("chapter.reorder"),
      chapter_ids: nonEmptyOrderSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("lesson.create"),
      ...lessonFields,
    })
    .strict()
    .superRefine(validateLesson),
  z
    .object({
      type: z.literal("lesson.update"),
      lesson_id: uuidSchema,
      chapter_id: uuidSchema,
      title: courseTitleSchema,
      description: descriptionSchema.optional(),
      lesson_type: lessonTypeSchema,
      video_provider: z.enum(["youtube", "bunny"]).nullable().optional(),
      video_ref: z.string().trim().max(2048).nullable().optional(),
      text_content: z.string().max(50_000).optional(),
      material_url: materialUrlSchema.nullable().optional(),
      is_free: z.boolean().optional(),
      is_published: z.boolean().optional(),
    })
    .strict()
    .superRefine(validateLesson),
  z
    .object({
      type: z.literal("lesson.delete"),
      lesson_id: uuidSchema,
    })
    .strict(),
  z
    .object({
      type: z.literal("lesson.reorder"),
      lesson_ids: nonEmptyOrderSchema,
    })
    .strict(),
  courseUpdateSchema,
  z
    .object({
      type: z.literal("course.workflow"),
      workflow_status: z.enum(["draft", "pending_review", "published"]),
    })
    .strict(),
  z
    .object({
      type: z.literal("course.member.add"),
      user_id: uuidSchema,
      role: z.enum(["instructor", "assistant"]),
    })
    .strict(),
  z
    .object({
      type: z.literal("course.member.remove"),
      user_id: uuidSchema,
    })
    .strict(),
]);

export type CourseMutation = z.infer<typeof courseMutationSchema>;
