import { NextRequest, NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import { createOrchestrator } from "@/lib/si";
import { usableModels } from "@/lib/si/config";
import { sanitizeBlocks } from "@/lib/si/blocks";
import { clientKey, rateLimit, tooMany } from "@/lib/security/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60; // the router's own time budget (50s) is deliberately below this

/**
 * Single-question endpoint used by the /si search box. It runs the same GeoNaija SI orchestrator as /api/si/chat
 * (classification, GeoNaija database retrieval, model routing and fallback, verification, learning memory),
 * with no conversation storage: one question in, one answer out.
 */
export async function POST(request: NextRequest) {
  const user = await apiUser();
  const rl = rateLimit(`search:${clientKey(request, user?.id)}`, user ? 20 : 8, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Please enter a valid question." }, { status: 400 });
  }
  const query = (body as { query?: unknown } | null)?.query;
  if (typeof query !== "string" || !query.trim() || query.length > 8000) {
    return NextResponse.json({ error: "Please enter a valid question." }, { status: 400 });
  }

  let modelCount = 0;
  try {
    modelCount = usableModels().length;
  } catch (error) {
    console.error("[GeoNaija SI] invalid AI configuration", error instanceof Error ? error.message : "Unknown configuration error");
    return NextResponse.json({ error: "GeoNaija SI has an invalid AI provider configuration. The site administrator should check the AI model settings in the server environment.", code: "AI_CONFIGURATION_INVALID" }, { status: 503 });
  }
  if (modelCount === 0) {
    return NextResponse.json({ error: "GeoNaija SI is not connected to an AI model yet. The site administrator must configure an AI model name and its matching API key before search can work.", code: "AI_NOT_CONFIGURED" }, { status: 503 });
  }

  try {
    const result = await createOrchestrator().handle({ message: query.trim(), userId: user?.id ?? null });
    const failed = result.status === "FAILED";
    return NextResponse.json({
      ...(failed ? { error: result.answer } : {}), // the client shows `error` for non-2xx responses
      answer: result.answer,
      status: result.status,
      task: result.classification.task,
      agent: result.classification.agent,
      sources: result.sources,
      verification: result.verification,
      blocks: sanitizeBlocks(result.blocks),
    }, { status: failed ? 503 : 200 });
  } catch (error) {
    console.error("[GeoNaija SI]", error instanceof Error ? error.message : "Unknown error");
    return NextResponse.json({ error: "SI could not process your request. Please try again." }, { status: 503 });
  }
}
