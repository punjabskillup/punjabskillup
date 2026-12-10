import { GetObjectCommand } from "@aws-sdk/client-s3";
import { NextResponse } from "next/server";
import { getR2Bucket, getR2Client } from "@/lib/cloudflare/r2";
import { requireCourseAccess } from "@/lib/courses/access";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const thumbnailKeyPattern =
  /^r2\/courses\/([0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})\/[^/]+\.(jpg|png|webp)$/i;

const contentTypes = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
} as const;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  const objectKey = path.join("/");
  const match = thumbnailKeyPattern.exec(objectKey);
  if (!match) return new NextResponse("Not found", { status: 404 });

  const supabase = await createClient();
  const { data: isPublishedThumbnail, error: publicLookupError } =
    await supabase.rpc("is_published_course_thumbnail", { p_name: objectKey });

  if (publicLookupError) {
    console.error("Course thumbnail public access lookup failed.", publicLookupError.message);
    return new NextResponse("Thumbnail is unavailable.", { status: 503 });
  }

  const isPublic = isPublishedThumbnail === true;
  if (!isPublic) {
    const access = await requireCourseAccess(match[1], ["owner", "instructor", "admin"]);
    if (!access.access) {
      return new NextResponse("Thumbnail is unavailable.", {
        status: access.response.status === 401 ? 401 : 404,
        headers: { "Cache-Control": "private, no-store" },
      });
    }

    const { data: course, error: courseError } = await access.access.supabase
      .from("courses")
      .select("id")
      .eq("id", match[1])
      .eq("thumbnail_path", objectKey)
      .maybeSingle();
    if (courseError) {
      console.error("Course thumbnail access lookup failed.", courseError.message);
      return new NextResponse("Thumbnail is unavailable.", { status: 503 });
    }
    if (!course) return new NextResponse("Not found", { status: 404 });
  }

  try {
    const result = await getR2Client().send(
      new GetObjectCommand({ Bucket: getR2Bucket(), Key: objectKey }),
    );
    if (!result.Body) return new NextResponse("Not found", { status: 404 });

    const headers = new Headers({
      "Content-Type": contentTypes[match[2].toLowerCase() as keyof typeof contentTypes],
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": isPublic ? "public, max-age=300" : "private, no-store",
    });
    if (result.ContentLength !== undefined) {
      headers.set("Content-Length", String(result.ContentLength));
    }
    return new Response(result.Body.transformToWebStream(), { headers });
  } catch (error) {
    console.error("Cloudflare R2 course thumbnail read failed.", error);
    return new NextResponse("Thumbnail is unavailable.", { status: 502 });
  }
}
