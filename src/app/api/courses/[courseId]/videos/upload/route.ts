import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { errorResponse, requireCourseAccess } from "@/lib/courses/access";

const courseIdSchema = z.string().uuid();
const uploadRequestSchema = z.object({
  title: z.string().trim().min(1).max(120),
  fileName: z.string().trim().min(1).max(240),
  fileSize: z.number().int().positive().max(100 * 1024 * 1024 * 1024),
  fileType: z.enum([
    "video/mp4",
    "video/webm",
    "video/quicktime",
    "video/x-matroska",
  ]),
  resumeVideoId: z.string().uuid().optional(),
}).strict();

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> },
) {
  if (!isSameOrigin(request)) return errorResponse("Invalid request origin.", 403);
  const { courseId: courseIdValue } = await params;
  const courseId = courseIdSchema.safeParse(courseIdValue);
  if (!courseId.success) return errorResponse("A valid course ID is required.", 400);

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("Invalid upload details.", 400);
  }
  const parsed = uploadRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return errorResponse("Choose a supported video file and enter a lesson title.", 400);
  }

  const access = await requireCourseAccess(courseId.data, ["owner", "instructor", "admin"]);
  if (!access.access) return access.response;

  const libraryId = process.env.BUNNY_STREAM_LIBRARY_ID;
  const apiKey = process.env.BUNNY_STREAM_API_KEY;
  if (!libraryId || !apiKey) {
    return errorResponse("Direct uploads are not configured. Add the Bunny Stream API key on the server.", 503);
  }

  try {
    let videoId = parsed.data.resumeVideoId;
    if (!videoId) {
      const createResponse = await fetch(
        `https://video.bunnycdn.com/library/${encodeURIComponent(libraryId)}/videos`,
        {
          method: "POST",
          headers: { AccessKey: apiKey, "Content-Type": "application/json" },
          body: JSON.stringify({ title: parsed.data.title }),
          cache: "no-store",
        },
      );
      const created: unknown = await createResponse.json();
      if (!createResponse.ok || typeof created !== "object" || created === null || !("guid" in created) || typeof created.guid !== "string") {
        console.error("Bunny Stream could not create an upload slot.", createResponse.status);
        return errorResponse("Bunny Stream could not prepare this upload. Try again.", 502);
      }
      videoId = created.guid;
    }

    const expires = Math.floor(Date.now() / 1000) + 60 * 60 * 12;
    const signature = createHash("sha256")
      .update(`${libraryId}${apiKey}${expires}${videoId}`)
      .digest("hex");

    return NextResponse.json({
      videoId,
      libraryId,
      signature,
      expires,
      endpoint: "https://video.bunnycdn.com/tusupload",
      fileType: parsed.data.fileType,
      fileName: parsed.data.fileName,
    });
  } catch (error) {
    console.error("Bunny Stream upload setup failed.", error instanceof Error ? error.message : "Unknown error");
    return errorResponse("Bunny Stream could not prepare this upload. Try again.", 502);
  }
}
