import type { AIModelConfig, ProviderId } from "./types";

const PROVIDERS: ProviderId[] = ["openai", "anthropic", "google"];

// Only names that are *placeholders for your choice*. Set AI_MODEL_N_NAME in the
// environment; these defaults exist so that local dev boots, not as a recommendation.
const DEFAULT_PROVIDER: Record<1 | 2 | 3, ProviderId> = { 1: "openai", 2: "anthropic", 3: "google" };

const PROVIDER_KEY_ENV: Record<ProviderId, string> = {
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  google: "GOOGLE_GENERATIVE_AI_API_KEY",
};

function num(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export function providerHasKey(p: ProviderId, env: NodeJS.ProcessEnv = process.env): boolean {
  const own = env[PROVIDER_KEY_ENV[p]];
  return Boolean(own && own.trim());
}

/** Reads AI_MODEL_{1,2,3}_PROVIDER / _NAME / pricing. A slot is skipped if it has no model name. */
export function loadModelConfigs(env: NodeJS.ProcessEnv = process.env): AIModelConfig[] {
  const out: AIModelConfig[] = [];
  for (const slot of [1, 2, 3] as const) {
    const name = env[`AI_MODEL_${slot}_NAME`]?.trim();
    if (!name) continue;
    const rawProvider = (env[`AI_MODEL_${slot}_PROVIDER`]?.trim().toLowerCase() || DEFAULT_PROVIDER[slot]) as ProviderId;
    if (!PROVIDERS.includes(rawProvider)) {
      throw new Error(`AI_MODEL_${slot}_PROVIDER must be one of ${PROVIDERS.join(", ")} (got "${rawProvider}")`);
    }
    out.push({
      slot,
      provider: rawProvider,
      name,
      inputPer1M: num(env[`AI_MODEL_${slot}_INPUT_PER_1M`]),
      outputPer1M: num(env[`AI_MODEL_${slot}_OUTPUT_PER_1M`]),
    });
  }
  return out;
}

/** Models whose provider key is present — the ones we can actually call. */
export function usableModels(env: NodeJS.ProcessEnv = process.env): AIModelConfig[] {
  return loadModelConfigs(env).filter((m) => providerHasKey(m.provider, env));
}

export function estimateCost(m: AIModelConfig, inputTokens: number, outputTokens: number): number | null {
  if (m.inputPer1M == null || m.outputPer1M == null) return null;
  return (inputTokens * m.inputPer1M + outputTokens * m.outputPer1M) / 1_000_000;
}
