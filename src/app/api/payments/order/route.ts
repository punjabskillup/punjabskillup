import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    { error: "Online checkout has been replaced by course enrollment requests." },
    { status: 410, headers: { "Cache-Control": "no-store" } },
  );
}
