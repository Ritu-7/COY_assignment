import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getFeed } from "@/lib/swipeService";

export function GET(req: NextRequest) {
  try {
    const db = getDb();
    const limit = Number(req.nextUrl.searchParams.get("limit") ?? "10");
    const safeLimit = isNaN(limit) || limit < 1 ? 10 : Math.min(limit, 100);
    const feed = getFeed(db, "me", safeLimit);
    return NextResponse.json(feed);
  } catch (err) {
    console.error("[GET /api/feed]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
