import { z } from "zod";
import { getBunnyVideoId, getYouTubeVideoId } from "@/lib/courses";

const uuidSchema = z.string().uuid();
const positionSchema = z.number().int().min(1).max(100_000);
const courseTitleSchema = z.string().trim().min(1).max(120);
const chapterTitleSchema = z.string().trim().min(1).max(160);
const descriptionSchema = z.string().trim().max(2000);
const thumbnailUrlSchema = z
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
  position: positionSchema,
  video_provider: z.enum(["youtube", "bunny"]),
  video_ref: z.string().trim().min(1).max(2048),
  is_free: z.boolean().optional(),
  is_published: z.boolean().optional(),
};

function validateLesson(
  lesson: {
    video_provider: "youtube" | "bunny";
    video_ref: string;
  },
  context: z.RefinementCtx,
) {
  const videoId =
    lesson.video_provider === "bunny"
      ? getBunnyVideoId(lesson.video_ref)
      : getYouTubeVideoId(lesson.video_ref);
  if (!videoId) {
    context.addIssue({
      code: "custom",
      message: "Enter a valid video ID or URL for the selected provider.",
      path: ["video_ref"],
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
      video_provider: z.enum(["youtube", "bunny"]),
      video_ref: z.string().trim().min(1).max(2048),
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
