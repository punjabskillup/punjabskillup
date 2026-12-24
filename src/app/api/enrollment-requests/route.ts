import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const enrollmentRequestSchema = z.object({
  course_id: z.string().uuid(),
  learner_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().regex(/^\+?[0-9][0-9 ()-]{7,18}$/),
  website: z.string().max(200).optional(),
});

function errorResponse(error: string, status: number) {
  return NextResponse.json(
    { error },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (origin) {
    try {
      if (new URL(origin).origin !== request.nextUrl.origin) {
        return errorResponse("Invalid request origin.", 403);
      }
    } catch {
      return errorResponse("Invalid request origin.", 403);
    }
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return errorResponse("Enter your name and phone number.", 400);
  }

  const parsed = enrollmentRequestSchema.safeParse(payload);
  if (!parsed.success) {
    return errorResponse("Enter a valid name and phone number.", 400);
  }

  // Ignore bot submissions without revealing that the hidden field is checked.
  if (parsed.data.website) {
    return NextResponse.json({ submitted: true }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.from("course_enrollment_requests").insert({
      course_id: parsed.data.course_id,
      learner_name: parsed.data.learner_name,
      phone: parsed.data.phone,
    });
    if (error) {
      console.error("Course enrollment request insert failed.", error.message);
      return errorResponse(
        error.code === "42501"
          ? "Enrollment requests are unavailable. Please contact the team."
          : "We couldn’t send your request. Please try again later.",
        500,
      );
    }
  } catch (error) {
    console.error(
      "Course enrollment request could not be submitted.",
      error instanceof Error ? error.message : "Unknown error",
    );
    return errorResponse("We couldn’t send your request. Please try again later.", 503);
  }

  return NextResponse.json({ submitted: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
}
