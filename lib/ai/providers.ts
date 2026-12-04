import { generateText } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import type { AIModelConfig, AIProvider, AIRequest, ProviderId } from "./types";

// Keys are read on the server only. Nothing here is ever imported by a client component.
function makeAdapter(id: ProviderId): AIProvider {
  return {
    id,
    async generate(model: AIModelConfig, req: AIRequest) {
      let languageModel;
      if (id === "openai") languageModel = createOpenAI({ apiKey: process.env.OPENAI_API_KEY })(model.name);
      else if (id === "anthropic") languageModel = createAnthropic({ apiKey: process.env.ANTHROPIC_API_KEY })(model.name);
      else languageModel = createGoogleGenerativeAI({ apiKey: process.env.GOOGLE_GENERATIVE_AI_API_KEY })(model.name);

      const result = await generateText({
        model: languageModel,
        system: req.system,
        prompt: req.prompt,
        maxOutputTokens: req.maxOutputTokens ?? 1500,
        temperature: req.temperature,
        timeout: 45_000,
      });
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
