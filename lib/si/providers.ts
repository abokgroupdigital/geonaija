import { generateText, type LanguageModel } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { keyForModel } from "./config";
import type { AIModelConfig, AIProvider, AIRequest, ProviderId } from "./types";

/**
 * Builds the SDK model for one slot. This is the only place provider SDKs are used.
 * Groq, OpenRouter and any other OpenAI-compatible endpoint share one adapter: only the base URL and key differ,
 * so adding a similar provider later needs configuration, not code.
 * Keys are read on the server only. Nothing here is ever imported by a client component.
 */
export function buildLanguageModel(model: AIModelConfig): LanguageModel {
  const apiKey = keyForModel(model); // this slot's AI_MODEL_N_API_KEY, else the provider-wide variable
  switch (model.provider) {
    case "openai": return createOpenAI({ apiKey })(model.name);
    case "anthropic": return createAnthropic({ apiKey })(model.name);
    case "google": return createGoogleGenerativeAI({ apiKey })(model.name);
    case "groq":
    case "openrouter":
    case "openai-compatible": {
      if (!model.baseUrl) throw new Error(`Slot ${model.slot}: no base URL for provider "${model.provider}".`);
      const site = process.env.NEXT_PUBLIC_SITE_URL;
      return createOpenAICompatible({
        name: model.provider,
        baseURL: model.baseUrl,
        apiKey,
        // OpenRouter uses these optional headers to attribute traffic to your app.
        headers: model.provider === "openrouter" ? { ...(site ? { "HTTP-Referer": site } : {}), "X-Title": "GeoNaija" } : undefined,
      })(model.name);
    }
  }
}

function makeAdapter(id: ProviderId): AIProvider {
  return {
    id,
    async generate(model: AIModelConfig, req: AIRequest) {
      const common = {
        model: buildLanguageModel(model),
        system: req.system,
        maxOutputTokens: req.maxOutputTokens ?? 1500,
        temperature: req.temperature,
        // The router passes what is left of the request's time budget; 40s is only the stand-alone default.
        timeout: req.timeoutMs ?? 40_000,
        // Transient errors are retried by the router (once, on the right model), not silently inside the SDK.
        maxRetries: 0,
      };
      const result = req.images?.length
        ? await generateText({
            ...common,
            messages: [{
              role: "user" as const,
              content: [
                { type: "text" as const, text: req.prompt },
                ...req.images.map((im) => ({ type: "image" as const, image: im.data, mediaType: im.mediaType })),
              ],
            }],
          })
        : await generateText({ ...common, prompt: req.prompt });
      return {
        text: result.text,
        inputTokens: result.usage?.inputTokens ?? 0,
        outputTokens: result.usage?.outputTokens ?? 0,
      };
    },
  };
}

const cache = new Map<ProviderId, AIProvider>();
export function getProvider(id: ProviderId): AIProvider {
  let p = cache.get(id);
  if (!p) {
    p = makeAdapter(id);
    cache.set(id, p);
  }
  return p;
}
