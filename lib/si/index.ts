import prisma from "@/lib/prisma";
import { usableModels } from "./config";
import { getProvider } from "./providers";
import { AIRouter } from "./router";
import { Orchestrator, type UsageRecord } from "./orchestrator";
import { buildContext } from "@/lib/rag/retrieval";
import { findImages, type Fetcher, type ImageDb } from "./images";
import type { ActivityId } from "./activities";
import { loadLearner, recordEvents } from "./teaching/progress";

export function createRouter() {
  return new AIRouter({ models: usableModels(), getProvider });
}

async function logUsage(r: UsageRecord) {
  await prisma.aiRequest.create({
    data: {
      userId: r.userId ?? null,
      task: r.task,
      agent: r.agent,
      provider: r.response?.provider,
      model: r.response?.model,
      inputTokens: r.response?.usage.inputTokens ?? 0,
      outputTokens: r.response?.usage.outputTokens ?? 0,
      costUsd: r.response?.usage.costUsd ?? null,
      latencyMs: r.response?.latencyMs ?? 0,
      status: r.status,
      usedFallback: r.response?.usedFallback ?? false,
      verified: r.verified,
      confidence: r.confidence,
      error: r.error?.slice(0, 2000),
    },
  });
}

/** Approved GeoNaija photos (State banners, attraction photos). Cached for 10 minutes; only APPROVED rows are ever read. */
let libCache: { at: number; states: Awaited<ReturnType<ImageDb["states"]>>; places: Awaited<ReturnType<ImageDb["places"]>> } | null = null;
async function loadLibrary() {
  if (libCache && Date.now() - libCache.at < 10 * 60_000) return libCache;
  const pick = { imageUrl: true, imageCredit: true, imageLicense: true, imageSourceUrl: true } as const;
  const [states, places] = await Promise.all([
    prisma.state.findMany({ where: { imageStatus: "APPROVED", imageUrl: { not: null } }, select: { name: true, ...pick } }),
    prisma.place.findMany({ where: { imageStatus: "APPROVED", imageUrl: { not: null }, isPublished: true }, select: { name: true, ...pick, state: { select: { name: true } } }, take: 600 }),
  ]);
  return (libCache = { at: Date.now(), states, places });
}
const imageDb: ImageDb = { states: async () => (await loadLibrary()).states, places: async () => (await loadLibrary()).places };

export function createOrchestrator() {
  return new Orchestrator({
    router: createRouter(),
    retrieve: buildContext,
    log: logUsage,
    learner: { load: loadLearner, record: recordEvents },
    findImages: (message: string, activity: ActivityId) => findImages(message, activity, { db: imageDb, fetch: fetch as unknown as Fetcher }),
  });
}
