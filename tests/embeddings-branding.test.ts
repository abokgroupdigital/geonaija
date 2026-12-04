import { test } from "node:test";
import assert from "node:assert/strict";
import { embeddingSetup } from "../lib/rag/embeddings";
import { brandCss } from "../lib/content";

const E = (o: Record<string, string>) => o as unknown as NodeJS.ProcessEnv;

test("embeddings: auto picks OpenAI, else Google, else off; explicit choice wins", () => {
  assert.equal(embeddingSetup(E({})), null);
  assert.ok(embeddingSetup(E({ OPENAI_API_KEY: "k" })));
  assert.equal(embeddingSetup(E({ OPENAI_API_KEY: "k" }))?.options, undefined);
  assert.deepEqual(embeddingSetup(E({ GOOGLE_GENERATIVE_AI_API_KEY: "k" }))?.options, { google: { outputDimensionality: 768 } });
  assert.deepEqual(embeddingSetup(E({ OPENAI_API_KEY: "a", GOOGLE_GENERATIVE_AI_API_KEY: "b", EMBEDDING_PROVIDER: "google" }))?.options, { google: { outputDimensionality: 768 } });
  assert.equal(embeddingSetup(E({ OPENAI_API_KEY: "a", EMBEDDING_PROVIDER: "none" })), null);
  assert.equal(embeddingSetup(E({ EMBEDDING_PROVIDER: "google" })), null); // chosen but no key
  // a Gemini key given only through a model slot is found too
  assert.ok(embeddingSetup(E({ AI_MODEL_3_NAME: "g", AI_MODEL_3_PROVIDER: "google", AI_MODEL_3_API_KEY: "k" })));
});

test("brandCss only ever emits valid hex colours", () => {
  assert.match(brandCss("#0A5C36", "#D4A017")!, /--brand-primary:#0A5C36;.*--brand-secondary:#D4A017/);
  assert.equal(brandCss("red", "#D4A017"), null);
  assert.equal(brandCss("#0A5C36;}body{display:none", "#D4A017"), null);
  assert.equal(brandCss(null, null), null);
});
