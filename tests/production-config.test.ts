import { test } from "node:test";
import assert from "node:assert/strict";
import { loadModelConfigs, usableModels, validateModelConfigs } from "../lib/si/config";
import { aiStartupReport } from "../lib/si/startup-check";
import { DEFAULT_GA_ID, resolveGaId } from "../lib/analytics";

const env = (o: Record<string, string>) => o as unknown as NodeJS.ProcessEnv;

test("SI is 'not connected' in each of the three ways a Vercel project is usually misconfigured", () => {
  assert.equal(usableModels(env({})).length, 0); // nothing set
  assert.equal(usableModels(env({ GOOGLE_GENERATIVE_AI_API_KEY: "k" })).length, 0); // key but no model name
  assert.equal(usableModels(env({ AI_MODEL_1_NAME: "gemini-x", GOOGLE_GENERATIVE_AI_API_KEY: "k" })).length, 0); // name + Gemini key, provider blank: slot 1 assumes openai
  assert.equal(usableModels(env({ AI_MODEL_1_PROVIDER: "google", AI_MODEL_1_NAME: "gemini-x", GOOGLE_GENERATIVE_AI_API_KEY: "k" })).length, 1); // fixed by naming the provider
  assert.equal(usableModels(env({ AI_MODEL_1_PROVIDER: "google", AI_MODEL_1_NAME: "gemini-x", AI_MODEL_1_API_KEY: "k" })).length, 1); // a slot's own key works too
  assert.throws(() => loadModelConfigs(env({ AI_MODEL_1_PROVIDER: "gemini", AI_MODEL_1_NAME: "x" })), /must be one of/); // misspelt provider
});

test("a blank provider is reported with the key that IS present, so the fix is obvious", () => {
  const v = validateModelConfigs(env({ AI_MODEL_1_NAME: "gemini-x", GOOGLE_GENERATIVE_AI_API_KEY: "SECRET-123" }));
  const msgs = v.issues.map((i) => i.message);
  assert.ok(msgs.some((m) => /AI_MODEL_1_PROVIDER is not set, so slot 1 assumes "openai"/.test(m)));
  assert.ok(msgs.some((m) => /A key for google is present.*AI_MODEL_1_PROVIDER=google/.test(m)));
  assert.ok(v.issues.some((i) => i.level === "error" && /No model is usable/.test(i.message)));
  assert.ok(!JSON.stringify(v).includes("SECRET-123"), "a key must never appear in diagnostics");
});

test("a blank provider is only a warning when the default provider's key is there", () => {
  const v = validateModelConfigs(env({ AI_MODEL_1_NAME: "gpt-x", OPENAI_API_KEY: "k" }));
  assert.ok(v.issues.some((i) => i.level === "warning" && /PROVIDER is not set/.test(i.message)));
  assert.ok(!v.issues.some((i) => i.level === "error" && /PROVIDER/.test(i.message)));
});

test("start-up report: says what is missing (and how to fix it), says what works, and never prints a key", () => {
  const none = aiStartupReport(env({}));
  assert.equal(none.level, "error");
  assert.ok(none.lines.some((l) => /AI_MODEL_1_PROVIDER, AI_MODEL_1_NAME and AI_MODEL_1_API_KEY/.test(l.text) && /redeploy/.test(l.text)));
  const ok = aiStartupReport(env({ AI_MODEL_1_PROVIDER: "google", AI_MODEL_1_NAME: "gemini-x", AI_MODEL_1_API_KEY: "SECRET-XYZ", AI_MODEL_2_PROVIDER: "groq", AI_MODEL_2_NAME: "llama-x", AI_MODEL_2_API_KEY: "SECRET-ABC" }));
  assert.equal(ok.level, "ok");
  assert.equal(ok.lines[0].text, "SI ready: slot 1 google/gemini-x, slot 2 groq/llama-x.");
  const bad = aiStartupReport(env({ AI_MODEL_1_PROVIDER: "gemini", AI_MODEL_1_NAME: "x", AI_MODEL_1_API_KEY: "SECRET-QQQ" }));
  assert.equal(bad.level, "error");
  assert.ok(!JSON.stringify([none, ok, bad]).match(/SECRET-/));
  assert.equal(aiStartupReport(env({ AI_MODEL_1_PROVIDER: "google", AI_MODEL_1_NAME: "g", AI_MODEL_1_API_KEY: "k" })).level, "warn"); // works, but only one model: no fallback
});

test("analytics ID: the default when unset; pasted quotes, spaces and invisible characters are cleaned; non-GA4 values fall back loudly", () => {
  assert.deepEqual(resolveGaId(undefined), { id: DEFAULT_GA_ID });
  assert.deepEqual(resolveGaId(""), { id: DEFAULT_GA_ID });
  assert.deepEqual(resolveGaId("   "), { id: DEFAULT_GA_ID });
  assert.equal(resolveGaId("G-ABCDEF1234").id, "G-ABCDEF1234");
  assert.equal(resolveGaId('  "G-ABCDEF1234"  ').id, "G-ABCDEF1234");
  assert.equal(resolveGaId("'g-abcdef1234'").id, "G-ABCDEF1234");
  assert.equal(resolveGaId("\u200BG-ABCDEF1234\n").id, "G-ABCDEF1234");
  for (const bad of ["GTM-ABC1234", "UA-123456-1", "G-", "G-AB", "https://x.example", "G-ABCDEF1234 G-ZZZZZZ9999"]) {
    const r = resolveGaId(bad);
    assert.equal(r.id, DEFAULT_GA_ID, bad);
    assert.match(r.warning ?? "", /not a GA4 measurement ID/, bad);
  }
  assert.equal(DEFAULT_GA_ID, "G-JPN2CCSQGB"); // the existing default is unchanged
});
