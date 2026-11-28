import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { getMatches } from "@/lib/swipeService";

export function GET() {
  try {
    const db = getDb();
    const matches = getMatches(db, "me");
    return NextResponse.json(matches);
  } catch (err) {
    console.error("[GET /api/matches]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
