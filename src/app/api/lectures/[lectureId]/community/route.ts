import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const lectureIdSchema = z.string().uuid();
const actionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("like") }).strict(),
  z.object({ action: z.literal("unlike") }).strict(),
  z.object({ action: z.literal("comment"), body: z.string().trim().min(1).max(2000) }).strict(),
]);

function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

function response(message: string, status: number) {
  return NextResponse.json({ message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ lectureId: string }> },
) {
  const { lectureId: rawId } = await params;
  const lectureId = lectureIdSchema.safeParse(rawId);
  if (!lectureId.success) return response("A valid lecture ID is required.", 400);
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return response("Please sign in to view lecture discussion.", 401);

  const [likes, myLike, comments] = await Promise.all([
    supabase.from("lecture_likes").select("lecture_id", { count: "exact", head: true }).eq("lecture_id", lectureId.data),
    supabase.from("lecture_likes").select("lecture_id").eq("lecture_id", lectureId.data).eq("user_id", user.id).maybeSingle(),
    supabase.from("lecture_comments").select("id,user_id,author_name,body,created_at").eq("lecture_id", lectureId.data).order("created_at", { ascending: false }).limit(50),
  ]);
  const error = likes.error ?? myLike.error ?? comments.error;
  if (error) {
    console.error("Could not load lecture discussion.", error.message);
    const status = error.code === "42501" ? 403 : 500;
    return response(status === 403 ? "Enroll in the course to join this lecture discussion." : "Lecture discussion could not be loaded.", status);
  }

  return NextResponse.json({
    likeCount: likes.count ?? 0,
    likedByMe: Boolean(myLike.data),
    comments: [...(comments.data ?? [])].reverse(),
  }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ lectureId: string }> },
) {
  if (!sameOrigin(request)) return response("Invalid request origin.", 403);
  const { lectureId: rawId } = await params;
  const lectureId = lectureIdSchema.safeParse(rawId);
  if (!lectureId.success) return response("A valid lecture ID is required.", 400);
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return response("Invalid request body.", 400);
  }
  const parsed = actionSchema.safeParse(payload);
  if (!parsed.success) return response("Write a comment of up to 2,000 characters.", 400);

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return response("Please sign in to join the discussion.", 401);

  let error: { code?: string; message: string } | null = null;
  if (parsed.data.action === "like") {
    const result = await supabase.from("lecture_likes").upsert(
      { lecture_id: lectureId.data, user_id: user.id },
      { onConflict: "lecture_id,user_id", ignoreDuplicates: true },
    );
    error = result.error;
  } else if (parsed.data.action === "unlike") {
    const result = await supabase.from("lecture_likes").delete().eq("lecture_id", lectureId.data).eq("user_id", user.id);
    error = result.error;
  } else {
    const metadataName = user.user_metadata.full_name ?? user.user_metadata.name;
    const authorName = (typeof metadataName === "string" && metadataName.trim()) || user.email || "Learner";
    const result = await supabase.from("lecture_comments").insert({
      lecture_id: lectureId.data,
      user_id: user.id,
      author_name: authorName.slice(0, 120),
      body: parsed.data.body,
    });
    error = result.error;
  }

  if (error) {
    console.error("Could not update lecture discussion.", error.message);
    const status = error.code === "42501" ? 403 : 500;
    return response(status === 403 ? "Enroll in the course to join this lecture discussion." : "Your change could not be saved.", status);
  }
  return NextResponse.json({ saved: true }, { headers: { "Cache-Control": "no-store" } });
}
