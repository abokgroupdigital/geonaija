import prisma from "@/lib/prisma";
import { usableModels } from "./config";
import { getProvider } from "./providers";
import { AIRouter } from "./router";
import { Orchestrator, type UsageRecord } from "./orchestrator";
import { buildContext } from "@/lib/rag/retrieval";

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

export function createOrchestrator() {
  return new Orchestrator({ router: createRouter(), retrieve: buildContext, log: logUsage });
}
