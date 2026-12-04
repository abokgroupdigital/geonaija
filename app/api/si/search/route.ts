import { NextRequest, NextResponse } from "next/server";
import { runGeoNaijaSI } from "@/lib/ai/orchestrator";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (
      typeof body.query !== "string" ||
      !body.query.trim() ||
      body.query.length > 8000
    ) {
      return NextResponse.json(
        { error: "Please enter a valid question." },
        { status: 400 }
      );
    }

    const result = await runGeoNaijaSI(body.query.trim());

    return NextResponse.json(result);
  } catch (error) {
    console.error("[GeoNaija SI]", error);

    return NextResponse.json(
      { error: "SI could not process your request. Please try again." },
      { status: 503 }
    );
  }
}