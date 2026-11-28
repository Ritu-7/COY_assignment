import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { recordSwipe } from "@/lib/swipeService";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { targetId, action } = body ?? {};

    if (!targetId || typeof targetId !== "string") {
      return NextResponse.json({ error: "Missing or invalid targetId" }, { status: 400 });
    }
    if (action !== "like" && action !== "pass") {
      return NextResponse.json({ error: "action must be 'like' or 'pass'" }, { status: 400 });
    }

    const db = getDb();
    const result = recordSwipe(db, "me", targetId, action);
    return NextResponse.json(result);
  } catch (err: unknown) {
    if (err instanceof Error) {
      if (err.message === "TARGET_NOT_FOUND") {
        return NextResponse.json({ error: "Profile not found" }, { status: 404 });
      }
      if (err.message === "SELF_SWIPE") {
        return NextResponse.json({ error: "Cannot swipe on yourself" }, { status: 400 });
      }
    }
    console.error("[POST /api/swipe]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
