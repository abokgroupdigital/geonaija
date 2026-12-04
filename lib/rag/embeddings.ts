import { embed, embedMany, type EmbeddingModel } from "ai";
import { createOpenAI } from "@ai-sdk/openai";
import { createGoogleGenerativeAI } from "@ai-sdk/google";
import { providerKey } from "@/lib/si/config";

/**
 * Embeddings are optional. With no usable key (or any failure) retrieval falls back to lexical BM25.
 * EMBEDDING_PROVIDER = openai | google | none. Empty = auto: OpenAI if it has a key, else Google, else off.
 * Stored vectors are only compared with vectors of the same length, so switching provider is safe;
 * older documents just use keyword search until they are uploaded again.
 */
const GOOGLE_DIMENSIONS = 768;

export function embeddingSetup(env: NodeJS.ProcessEnv = process.env): { model: EmbeddingModel; options?: Record<string, Record<string, number>> } | null {
  const choice = (env.EMBEDDING_PROVIDER || "").trim().toLowerCase();
  if (choice === "none") return null;
  const openaiKey = providerKey("openai", env);
  const googleKey = providerKey("google", env);
  const useGoogle = choice === "google" || (!choice && !openaiKey && googleKey);
  if (useGoogle) {
    if (!googleKey) return null;
    const name = env.EMBEDDING_MODEL || "gemini-embedding-001";
    return { model: createGoogleGenerativeAI({ apiKey: googleKey }).embedding(name), options: { google: { outputDimensionality: GOOGLE_DIMENSIONS } } };
  }
  if (!openaiKey) return null;
  return { model: createOpenAI({ apiKey: openaiKey }).embedding(env.EMBEDDING_MODEL || "text-embedding-3-small") };
}

export async function embedTexts(texts: string[]): Promise<number[][] | null> {
  const m = embeddingSetup();
  if (!m || texts.length === 0) return null;
  try {
    const out: number[][] = [];
    for (let i = 0; i < texts.length; i += 64) {
      const { embeddings } = await embedMany({ model: m.model, values: texts.slice(i, i + 64), providerOptions: m.options });
      out.push(...embeddings);
    }
    return out;
  } catch (e) {
    console.warn("embedTexts failed; using lexical retrieval", e instanceof Error ? e.message : e);
    return null;
  }
}

export async function embedQuery(text: string): Promise<number[] | null> {
  const m = embeddingSetup();
  if (!m) return null;
  try {
    const { embedding } = await embed({ model: m.model, value: text, providerOptions: m.options });
    return embedding;
  } catch {
    return null;
  }
}
