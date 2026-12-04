import { estimateCost } from "./config";
import { classifyAiError, type AiErrorKind } from "./errors";
import type { AIModelConfig, AIProvider, AIRequest, AIResponse, Capability } from "./types";

export interface Attempt { slot: number; error: string; kind: AiErrorKind; pass: number }

export class AIUnavailableError extends Error {
  constructor(message: string, public readonly attempts: Attempt[] | { slot: number; error: string }[] = []) {
    super(message);
    this.name = "AIUnavailableError";
  }
  /** The distinct failure kinds seen, most useful first. */
  get kinds(): AiErrorKind[] {
    return [...new Set((this.attempts as Partial<Attempt>[]).map((a) => a.kind).filter((k): k is AiErrorKind => Boolean(k)))];
  }
}

export interface RouterOptions {
  models: AIModelConfig[];
  getProvider: (id: AIModelConfig["provider"]) => AIProvider;
  /** Injectable for tests. */
  now?: () => number;
  sleep?: (ms: number) => Promise<void>;
  /**
   * Total wall-clock budget for one generate() call, across every model and retry. Must stay below the route's
   * maxDuration (60s) — before this existed, three 45s timeouts could outlive the function and the browser got a
   * non-JSON gateway error instead of an answer.
   */
  budgetMs?: number;
  /** Pause before the single retry pass. */
  retryDelayMs?: number;
}

export interface GenerateOptions {
  /** Capabilities the task needs. Models that declare them are tried first; others remain as fallbacks. */
  prefer?: Capability[];
}

const MIN_ATTEMPT_MS = 4_000;

/**
 * Task-aware model router with ordered fallback.
 *  - Pass 1 tries each configured model once, in preference order (a failure moves straight to the next provider).
 *  - Pass 2 (only if time remains) re-tries just the models whose failure looked transient (rate limit, timeout, overload, network).
 *  - Errors that retrying cannot fix (bad key, unknown model, oversized request) are never retried.
 * That is at most two attempts per model, so there is no retry loop.
 */
export class AIRouter {
  constructor(private readonly opts: RouterOptions) {}

  get models() {
    return this.opts.models;
  }

  order(preferred: (1 | 2 | 3)[] = [], prefer: Capability[] = []): AIModelConfig[] {
    const bySlot = new Map(this.opts.models.map((m) => [m.slot, m]));
    const slotFirst = preferred.map((s) => bySlot.get(s)).filter((m): m is AIModelConfig => Boolean(m));
    const rest = this.opts.models.filter((m) => !slotFirst.includes(m));
    const base = [...slotFirst, ...rest];
    if (prefer.length === 0) return base;
    const fits = (m: AIModelConfig) => prefer.every((c) => m.capabilities?.includes(c));
    return [...base.filter(fits), ...base.filter((m) => !fits(m))];
  }

  async generate(req: AIRequest, preferred: (1 | 2 | 3)[] = [], gen: GenerateOptions = {}): Promise<AIResponse> {
    let order = this.order(preferred, gen.prefer);
    if (req.images?.length) {
      // Never send a picture to a model that cannot see it: that would be a guaranteed failure, not a fallback.
      order = order.filter((m) => m.capabilities?.includes("vision"));
      if (order.length === 0) throw new AIUnavailableError("No configured AI model can read images. Declare AI_MODEL_N_CAPABILITIES=vision for a vision-capable model.");
    }
    if (order.length === 0) {
      throw new AIUnavailableError("No AI model is configured. Set AI_MODEL_1_NAME and the matching provider API key.");
    }
    const now = this.opts.now ?? Date.now;
    const sleep = this.opts.sleep ?? ((ms: number) => new Promise<void>((r) => setTimeout(r, ms)));
    const budget = this.opts.budgetMs ?? 50_000;
    const startedAll = now();
    const deadline = startedAll + budget;
    const attempts: Attempt[] = [];
    const retryable = new Map<number, AIModelConfig>();

    const tryModel = async (model: AIModelConfig, index: number, pass: number): Promise<AIResponse | null> => {
      const remaining = deadline - now();
      if (remaining < MIN_ATTEMPT_MS) {
        attempts.push({ slot: model.slot, error: "Skipped: request time budget used up", kind: "timeout", pass });
        return null;
      }
      const started = now();
      try {
        const r = await this.opts.getProvider(model.provider).generate(model, { ...req, timeoutMs: Math.min(req.timeoutMs ?? 40_000, remaining - 500) });
        return {
          text: r.text,
          provider: model.provider,
          model: model.name,
          slot: model.slot,
          usage: { inputTokens: r.inputTokens, outputTokens: r.outputTokens, costUsd: estimateCost(model, r.inputTokens, r.outputTokens) },
          latencyMs: now() - started,
          usedFallback: index > 0 || pass > 1,
        };
      } catch (e) {
        const c = classifyAiError(e);
        attempts.push({ slot: model.slot, error: c.detail, kind: c.kind, pass });
        if (c.retryable) retryable.set(model.slot, model); else retryable.delete(model.slot);
        return null;
      }
    };

    for (let i = 0; i < order.length; i++) {
      const ok = await tryModel(order[i], i, 1);
      if (ok) return ok;
    }
    if (retryable.size > 0 && deadline - now() > MIN_ATTEMPT_MS + (this.opts.retryDelayMs ?? 1_500)) {
      await sleep(this.opts.retryDelayMs ?? 1_500);
      const again = order.filter((m) => retryable.has(m.slot));
      for (let i = 0; i < again.length; i++) {
        const ok = await tryModel(again[i], order.indexOf(again[i]), 2);
        if (ok) return ok;
      }
    }
    throw new AIUnavailableError("All configured AI models failed.", attempts);
  }

  /** Run the same request on specific slots independently (for verification). Never falls back across slots. */
  async generateOnSlot(slot: 1 | 2 | 3, req: AIRequest): Promise<AIResponse> {
    const model = this.opts.models.find((m) => m.slot === slot);
    if (!model) throw new AIUnavailableError(`Model slot ${slot} is not configured.`);
    const now = this.opts.now ?? Date.now;
    const started = now();
    const r = await this.opts.getProvider(model.provider).generate(model, { timeoutMs: 25_000, ...req });
    return {
      text: r.text,
      provider: model.provider,
      model: model.name,
      slot: model.slot,
      usage: { inputTokens: r.inputTokens, outputTokens: r.outputTokens, costUsd: estimateCost(model, r.inputTokens, r.outputTokens) },
      latencyMs: now() - started,
      usedFallback: false,
    };
  }
}
