import { NextRequest, NextResponse } from "next/server";
import { verifyCandidateChange, type CandidateChange } from "@/lib/updater/verification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const secret = process.env.UPDATE_CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const change = await request.json() as CandidateChange;
    const valid =
      typeof change.entityType === "string" &&
      typeof change.entityId === "string" &&
      typeof change.field === "string" &&
      typeof change.evidence === "string" &&
      typeof change.sourceUrl === "string" &&
      ["LOW", "MEDIUM", "HIGH"].includes(change.risk);

    if (!valid) return NextResponse.json({ error: "Invalid candidate change payload" }, { status: 400 });
    const result = await verifyCandidateChange(change);
    return NextResponse.json(result);
  } catch (error) {
    console.error("[GeoNaija updater verification]", error);
    return NextResponse.json({ error: "Verification could not be completed" }, { status: 503 });
  }
}
