import { estimateCost } from "./config";
import type { AIModelConfig, AIProvider, AIRequest, AIResponse } from "./types";

export class AIUnavailableError extends Error {
  constructor(message: string, public readonly attempts: { slot: number; error: string }[] = []) {
    super(message);
    this.name = "AIUnavailableError";
  }
}

export interface RouterOptions {
  models: AIModelConfig[];
  getProvider: (id: AIModelConfig["provider"]) => AIProvider;
  /** Injectable for tests. */
  now?: () => number;
}

/**
 * Task-aware model router with ordered fallback.
 * `preferred` is a list of slots to try first (e.g. [2] for a research task);
 * remaining configured models follow as fallbacks. One failure never ends the request.
 */
export class AIRouter {
  constructor(private readonly opts: RouterOptions) {}

  get models() {
    return this.opts.models;
  }

  order(preferred: (1 | 2 | 3)[] = []): AIModelConfig[] {
    const bySlot = new Map(this.opts.models.map((m) => [m.slot, m]));
    const first = preferred.map((s) => bySlot.get(s)).filter((m): m is AIModelConfig => Boolean(m));
    const rest = this.opts.models.filter((m) => !first.includes(m));
    return [...first, ...rest];
  }

  async generate(req: AIRequest, preferred: (1 | 2 | 3)[] = []): Promise<AIResponse> {
    const order = this.order(preferred);
    if (order.length === 0) {
      throw new AIUnavailableError("No AI model is configured. Set AI_MODEL_1_NAME and the matching provider API key.");
    }
    const now = this.opts.now ?? Date.now;
    const attempts: { slot: number; error: string }[] = [];

    for (let i = 0; i < order.length; i++) {
      const model = order[i];
      const started = now();
      try {
        const r = await this.opts.getProvider(model.provider).generate(model, req);
        return {
          text: r.text,
          provider: model.provider,
          model: model.name,
          slot: model.slot,
          usage: {
            inputTokens: r.inputTokens,
            outputTokens: r.outputTokens,
            costUsd: estimateCost(model, r.inputTokens, r.outputTokens),
          },
          latencyMs: now() - started,
          usedFallback: i > 0,
        };
      } catch (e) {
        attempts.push({ slot: model.slot, error: e instanceof Error ? e.message : String(e) });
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
    const r = await this.opts.getProvider(model.provider).generate(model, req);
    return {
      text: r.text,
      provider: model.provider,
      model: model.name,
      slot: model.slot,
      usage: {
        inputTokens: r.inputTokens,
        outputTokens: r.outputTokens,
        costUsd: estimateCost(model, r.inputTokens, r.outputTokens),
      },
      latencyMs: now() - started,
      usedFallback: false,
    };
  }
}
