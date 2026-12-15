import { CAPABILITIES, type AIModelConfig, type Capability, type ProviderId } from "./types";

const PROVIDERS: ProviderId[] = ["openai", "anthropic", "google", "groq", "openrouter", "openai-compatible"];

/** Known OpenAI-compatible endpoints. Any slot can override with AI_MODEL_N_BASE_URL. */
export const PROVIDER_BASE_URL: Partial<Record<ProviderId, string>> = {
  groq: "https://api.groq.com/openai/v1",
  openrouter: "https://openrouter.ai/api/v1",
};

// Only names that are *placeholders for your choice*. Set AI_MODEL_N_NAME in the
// environment; these defaults exist so that local dev boots, not as a recommendation.
const DEFAULT_PROVIDER: Record<1 | 2 | 3, ProviderId> = { 1: "openai", 2: "anthropic", 3: "google" };

const PROVIDER_KEY_ENV: Record<ProviderId, string> = {
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  google: "GOOGLE_GENERATIVE_AI_API_KEY",
  groq: "GROQ_API_KEY",
  openrouter: "OPENROUTER_API_KEY",
  "openai-compatible": "OPENAI_COMPATIBLE_API_KEY",
};

/** Provider-level facts that are documented by the providers themselves (Gemini models accept images). Everything else must be declared. */
const PROVIDER_DEFAULT_CAPABILITIES: Partial<Record<ProviderId, Capability[]>> = { google: ["vision"] };

export function parseCapabilities(raw: string | undefined, provider: ProviderId): Capability[] {
  const declared = (raw ?? "").split(",").map((s) => s.trim().toLowerCase()).filter((s): s is Capability => (CAPABILITIES as readonly string[]).includes(s));
  return [...new Set([...(PROVIDER_DEFAULT_CAPABILITIES[provider] ?? []), ...declared])];
}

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
    const baseUrl = env[`AI_MODEL_${slot}_BASE_URL`]?.trim() || PROVIDER_BASE_URL[rawProvider];
    if (baseUrl && !/^https?:\/\//i.test(baseUrl)) throw new Error(`AI_MODEL_${slot}_BASE_URL must start with http:// or https://`);
    if (rawProvider === "openai-compatible" && !baseUrl) throw new Error(`AI_MODEL_${slot}_BASE_URL is required when AI_MODEL_${slot}_PROVIDER=openai-compatible`);
    out.push({
      slot,
      provider: rawProvider,
      name,
      baseUrl,
      apiKey: env[`AI_MODEL_${slot}_API_KEY`]?.trim() || undefined,
      inputPer1M: num(env[`AI_MODEL_${slot}_INPUT_PER_1M`]),
      outputPer1M: num(env[`AI_MODEL_${slot}_OUTPUT_PER_1M`]),
      capabilities: parseCapabilities(env[`AI_MODEL_${slot}_CAPABILITIES`], rawProvider),
    });
  }
  return out;
}

/** The key a model will use: its own AI_MODEL_N_API_KEY, else the provider-wide key. */
export function keyForModel(m: AIModelConfig, env: NodeJS.ProcessEnv = process.env): string | undefined {
  return m.apiKey || env[PROVIDER_KEY_ENV[m.provider]]?.trim() || undefined;
}

/** Models that have a key (their own or the provider's) — the ones we can actually call. */
export function usableModels(env: NodeJS.ProcessEnv = process.env): AIModelConfig[] {
  return loadModelConfigs(env).filter((m) => Boolean(keyForModel(m, env)));
}

export function estimateCost(m: AIModelConfig, inputTokens: number, outputTokens: number): number | null {
  if (m.inputPer1M == null || m.outputPer1M == null) return null;
  return (inputTokens * m.inputPer1M + outputTokens * m.outputPer1M) / 1_000_000;
}

/** A key for a provider, wherever it is set: any slot using that provider, else the provider-wide variable. Used by embeddings. */
export function providerKey(p: ProviderId, env: NodeJS.ProcessEnv = process.env): string | undefined {
  for (const m of loadModelConfigs(env)) if (m.provider === p && keyForModel(m, env)) return keyForModel(m, env);
  return env[PROVIDER_KEY_ENV[p]]?.trim() || undefined;
}

export interface ConfigIssue { slot: number; level: "error" | "warning"; message: string }

/**
 * Checks the AI_MODEL_N_* variables WITHOUT throwing and without revealing any key. Used by the admin health endpoint
 * so a typo (wrong provider name, missing key, OpenRouter name without "vendor/") is reported instead of silently
 * producing "temporarily unavailable".
 */
export function validateModelConfigs(env: NodeJS.ProcessEnv = process.env): { issues: ConfigIssue[]; slots: { slot: number; provider: string; model: string; hasKey: boolean; capabilities: Capability[] }[] } {
  const issues: ConfigIssue[] = [];
  const slots: { slot: number; provider: string; model: string; hasKey: boolean; capabilities: Capability[] }[] = [];
  for (const slot of [1, 2, 3] as const) {
    const name = env[`AI_MODEL_${slot}_NAME`]?.trim();
    const provRaw = env[`AI_MODEL_${slot}_PROVIDER`]?.trim().toLowerCase();
    if (!name) {
      if (provRaw || env[`AI_MODEL_${slot}_API_KEY`]) issues.push({ slot, level: "warning", message: `AI_MODEL_${slot}_NAME is empty, so slot ${slot} is ignored.` });
      continue;
    }
    const provider = (provRaw || DEFAULT_PROVIDER[slot]) as ProviderId;
    if (!PROVIDERS.includes(provider)) { issues.push({ slot, level: "error", message: `AI_MODEL_${slot}_PROVIDER "${provRaw}" is not one of ${PROVIDERS.join(", ")}.` }); continue; }
    const hasKey = Boolean((env[`AI_MODEL_${slot}_API_KEY`] ?? "").trim() || (env[PROVIDER_KEY_ENV[provider]] ?? "").trim());
    // A blank provider is not an error (the slot falls back to a default), but it is the most common reason a correct key is ignored.
    if (!provRaw) issues.push({ slot, level: hasKey ? "warning" : "error", message: `AI_MODEL_${slot}_PROVIDER is not set, so slot ${slot} assumes "${provider}". Set it explicitly (${PROVIDERS.join(", ")}); a key for a different provider is not used.` });
    if (!hasKey) {
      const others = (Object.keys(PROVIDER_KEY_ENV) as ProviderId[]).filter((p) => p !== provider && (env[PROVIDER_KEY_ENV[p]] ?? "").trim());
      issues.push({ slot, level: "error", message: `Slot ${slot} (${provider}) has no API key: set AI_MODEL_${slot}_API_KEY or ${PROVIDER_KEY_ENV[provider]}.${others.length ? ` A key for ${others.join(", ")} is present: if that is the provider you meant, set AI_MODEL_${slot}_PROVIDER=${others[0]}.` : ""}` });
    }
    if (provider === "openrouter" && !name.includes("/")) issues.push({ slot, level: "warning", message: `OpenRouter model names look like "vendor/model"; "${name}" has no "/".` });
    if (provider === "google" && /^models\//.test(name)) issues.push({ slot, level: "warning", message: `Use the bare Gemini model name (e.g. "gemini-2.5-flash"), without the "models/" prefix.` });
    if (/\s/.test(name)) issues.push({ slot, level: "error", message: `AI_MODEL_${slot}_NAME contains whitespace.` });
    slots.push({ slot, provider, model: name, hasKey, capabilities: parseCapabilities(env[`AI_MODEL_${slot}_CAPABILITIES`], provider) });
  }
  if (slots.filter((s) => s.hasKey).length === 1) issues.push({ slot: 0, level: "warning", message: "Only one model is usable, so there is no provider fallback. Configure a second slot (e.g. Groq or OpenRouter) for resilience." });
  if (slots.filter((s) => s.hasKey).length === 0) issues.push({ slot: 0, level: "error", message: "No model is usable: GeoNaija SI cannot answer." });
  return { issues, slots };
}
