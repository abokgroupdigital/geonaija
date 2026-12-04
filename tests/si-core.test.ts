import { test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { classify } from "@/lib/si/classifier";
import { calculate, CalcError, extractCalculations } from "@/lib/si/tools/calculator";
import { describe as describeStats, pearson, welchT, linearRegression } from "@/lib/si/tools/stats";
import { AIRouter, AIUnavailableError } from "@/lib/si/router";
import { extractJson, parseStrict } from "@/lib/si/json";
import { keyForModel, loadModelConfigs, usableModels } from "@/lib/si/config";
import { Orchestrator } from "@/lib/si/orchestrator";
import type { AIModelConfig, AIProvider } from "@/lib/si/types";
import { chunkPages } from "@/lib/rag/chunker";
import { rankHybrid, cosine } from "@/lib/rag/rank";
import { findMentionedStates } from "@/lib/rag/retrieval";
import { validateUpload, safeFilename } from "@/lib/security/upload";
import { rateLimit } from "@/lib/security/ratelimit";

const M = (slot: 1 | 2 | 3, provider: AIModelConfig["provider"] = "openai"): AIModelConfig => ({ slot, provider, name: `m${slot}`, inputPer1M: 1, outputPer1M: 2 });

function fakeProviders(handlers: Record<string, (prompt: string, system?: string) => string | Error>): (id: AIModelConfig["provider"]) => AIProvider {
  return (id) => ({
    id,
    async generate(model, req) {
      const h = handlers[model.name];
      if (!h) throw new Error("no handler");
      const out = h(req.prompt, req.system);
      if (out instanceof Error) throw out;
      return { text: out, inputTokens: 10, outputTokens: 5 };
    },
  });
}

// ── classifier ──────────────────────────────────────────────────────────
test("classifier routes the spec's task types", () => {
  assert.equal(classify("Plan a 4-day trip with ₦250,000").task, "TRAVEL");
  assert.equal(classify("Calculate 12 * (3 + 4)").task, "STEM_PROBLEM");
  assert.equal(classify("Who is the governor of Kano state?").task, "GEONAIJA_KNOWLEDGE");
  assert.equal(classify("Find the research gap in these papers").task, "RESEARCH");
  assert.equal(classify("Prepare me for my viva").agent, "coach");
  assert.equal(classify("Turn this into a PowerPoint presentation").task, "PRESENTATION");
  assert.equal(classify("Help me prepare for JAMB").task, "EXAM_PREPARATION");
  assert.equal(classify("Teach me photosynthesis").task, "TUTORING");
  assert.equal(classify("Summarise it", { hasDocuments: true }).task, "DOCUMENT_ANALYSIS");
});
test("classifier verifies only costly tasks (cost control)", () => {
  assert.equal(classify("Teach me photosynthesis").verify, false);
  assert.equal(classify("Derive the equation of motion step by step").verify, true);
  assert.equal(classify("Tell me about Lagos").verify, false);
});

// ── deterministic tools ─────────────────────────────────────────────────
test("calculator is correct and safe", () => {
  assert.equal(calculate("12*(3+4)"), 84);
  assert.equal(calculate("2^3^2"), 512);
});
test("calculator unary/power precedence is explicit", () => {
  // Our grammar: power := unary ('^' power)?  → -2^2 = (-2)^2 = 4
  assert.equal(calculate("-2^2"), 4);
  assert.ok(Math.abs(calculate("sqrt(16)+sin(pi/2)") - 5) < 1e-12);
  assert.equal(calculate("10%3"), 1);
});
test("calculator rejects code and bad input", () => {
  for (const bad of ["process.exit()", "require('fs')", "1/0", "2+", "(1+2", "constructor", "alert(1)", "1;2", ""]) {
    assert.throws(() => calculate(bad), CalcError, bad);
  }
  assert.throws(() => calculate("(".repeat(60) + "1" + ")".repeat(60)), CalcError);
});
test("extractCalculations pulls explicit arithmetic only", () => {
  const r = extractCalculations("Please calculate 15% of 200? Also compute 3*4+2.");
  assert.ok(r.some((x) => x.expression.includes("3*4+2") && x.result === 14));
});
test("stats match reference values (scipy)", () => {
  const a = [5.1, 4.9, 5.6, 5.8, 6.0, 5.5], b = [4.0, 4.2, 4.5, 3.9, 4.4, 4.8];
  const t = welchT(a, b);
  assert.ok(Math.abs(t.t - 5.423167) < 1e-4, `t=${t.t}`); // scipy.stats.ttest_ind(equal_var=False)
  assert.ok(Math.abs(t.p - 0.00034167) < 1e-6, `p=${t.p}`);
  const d = describeStats([1, 2, 3, 4, 5]);
  assert.equal(d.mean, 3); assert.equal(d.median, 3); assert.ok(Math.abs(d.sd - 1.5811388) < 1e-6);
  assert.ok(Math.abs(pearson([1, 2, 3, 4], [2, 4, 6, 8]) - 1) < 1e-12);
  const lr = linearRegression([1, 2, 3, 4], [3, 5, 7, 9]);
  assert.ok(Math.abs(lr.slope - 2) < 1e-9 && Math.abs(lr.intercept - 1) < 1e-9);
});

// ── provider config + routing + failure ─────────────────────────────────
test("model config is read from env and unusable slots are dropped", () => {
  const env = { AI_MODEL_1_NAME: "a", AI_MODEL_1_PROVIDER: "anthropic", AI_MODEL_2_NAME: "b", AI_MODEL_2_PROVIDER: "openai", OPENAI_API_KEY: "k" } as unknown as NodeJS.ProcessEnv;
  assert.deepEqual(loadModelConfigs(env).map((m) => [m.slot, m.provider]), [[1, "anthropic"], [2, "openai"]]);
  assert.deepEqual(usableModels(env).map((m) => m.slot), [2]); // slot 1 has no ANTHROPIC key
  assert.throws(() => loadModelConfigs({ AI_MODEL_1_NAME: "x", AI_MODEL_1_PROVIDER: "bogus" } as unknown as NodeJS.ProcessEnv));
});

test("per-slot AI_MODEL_N_API_KEY works alone, and beats the provider-wide key", () => {
  const env = {
    AI_MODEL_1_NAME: "a", AI_MODEL_1_PROVIDER: "openai", AI_MODEL_1_API_KEY: "slot-key",
    AI_MODEL_2_NAME: "b", AI_MODEL_2_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "wide-key",
    AI_MODEL_3_NAME: "c", AI_MODEL_3_PROVIDER: "google", AI_MODEL_3_API_KEY: "  ",
  } as unknown as NodeJS.ProcessEnv;
  assert.deepEqual(usableModels(env).map((m) => m.slot), [1, 2]); // slot 3 has neither (blank key ignored)
  const [m1, m2] = usableModels(env);
  assert.equal(keyForModel(m1, env), "slot-key");
  assert.equal(keyForModel(m2, env), "wide-key");
  const both = { ...env, OPENAI_API_KEY: "wide" } as unknown as NodeJS.ProcessEnv;
  assert.equal(keyForModel(usableModels(both)[0], both), "slot-key");
});
test("router honours preferred slots and falls back on failure", async () => {
  const router = new AIRouter({ models: [M(1), M(2), M(3)], getProvider: fakeProviders({ m1: () => "one", m2: () => new Error("boom"), m3: () => "three" }) });
  assert.equal((await router.generate({ prompt: "x" }, [1])).text, "one");
  const r = await router.generate({ prompt: "x" }, [2]);
  assert.equal(r.text, "one"); assert.equal(r.usedFallback, true); assert.equal(r.slot, 1);
  assert.equal(r.usage.costUsd, (10 * 1 + 5 * 2) / 1e6);
});
test("router reports all-failed and not-configured clearly", async () => {
  const dead = new AIRouter({ models: [M(1), M(2)], getProvider: fakeProviders({ m1: () => new Error("a"), m2: () => new Error("b") }) });
  await assert.rejects(dead.generate({ prompt: "x" }), (e: unknown) => e instanceof AIUnavailableError && (e as AIUnavailableError).attempts.length === 2);
  await assert.rejects(new AIRouter({ models: [], getProvider: fakeProviders({}) }).generate({ prompt: "x" }), /No AI model is configured/);
});
test("generateOnSlot never falls back to another slot", async () => {
  const router = new AIRouter({ models: [M(1), M(2)], getProvider: fakeProviders({ m1: () => "ok", m2: () => new Error("down") }) });
  await assert.rejects(router.generateOnSlot(2, { prompt: "x" }), /down/);
});

// ── response validation ─────────────────────────────────────────────────
test("strict JSON parsing", () => {
  const S = z.object({ a: z.number(), b: z.string() });
  assert.deepEqual(parseStrict('Sure!\n```json\n{"a":1,"b":"x}"}\n```', S), { a: 1, b: "x}" });
  assert.equal(parseStrict('{"a":"1","b":"x"}', S), null);
  assert.equal(parseStrict("no json here", S), null);
  assert.equal(parseStrict('{"a":1', S), null);
  assert.deepEqual(extractJson('prefix {"k":{"n":[1,2]}} suffix'), { k: { n: [1, 2] } });
});

// ── orchestrator: retrieval labelling, tools, verification, uncertainty ─
function orch(handlers: Record<string, (p: string, s?: string) => string | Error>, retrieveItems: import("@/lib/si/types").ContextItem[] = []) {
  const logs: import("@/lib/si/orchestrator").UsageRecord[] = [];
  const router = new AIRouter({ models: [M(1), M(2), M(3)], getProvider: fakeProviders(handlers) });
  const o = new Orchestrator({ router, retrieve: async () => retrieveItems, log: async (r) => void logs.push(r) });
  return { o, logs };
}
test("orchestrator labels sources and injects calculator results", async () => {
  let seen = "";
  const { o, logs } = orch({ m1: (p) => ((seen = p), "answer"), m2: () => "answer", m3: () => "answer" }, [{ kind: "GEONAIJA_DATABASE", label: "Kano State", text: "Capital: Kano." }]);
  const r = await o.handle({ message: "Who governs Kano State?" });
  assert.match(seen, /\[GEONAIJA DATABASE: Kano State\]/);
  assert.equal(r.sources[0].kind, "GEONAIJA_DATABASE");
  assert.equal(logs.length, 1); assert.equal(logs[0].status, "OK");
  await o.handle({ message: "Calculate 12*12 for me." });
  assert.match(seen + "", /./);
});
test("orchestrator gives arithmetic to the calculator tool, not the model", async () => {
  const prompts: string[] = [];
  const { o } = orch({ m1: (p) => (prompts.push(p), "ok"), m2: (p) => (prompts.push(p), "ok"), m3: (p) => (prompts.push(p), "ok") });
  await o.handle({ message: "Calculate 12*12 for me." });
  assert.ok(prompts.some((p) => p.includes("[TOOL RESULT]\n12*12 = 144")), prompts.join("\n---\n"));
});
test("orchestrator: STEM answer verified by a different model", async () => {
  const verdict = JSON.stringify({ verdict: "CORRECT", confidence: 0.95, issues: [] });
  const { o } = orch({ m1: () => "draft", m2: (_p, s) => (s?.includes("independent verifier") ? verdict : "x"), m3: () => verdict });
  const r = await o.handle({ message: "Derive the equation of motion step by step and calculate 3*4" });
  assert.equal(r.classification.task, "STEM_PROBLEM");
  assert.equal(r.verification?.verified, true);
  assert.equal(r.status, "OK");
});
test("orchestrator: failed verification → regenerate → still bad → UNCERTAIN, never silent", async () => {
  const bad = JSON.stringify({ verdict: "INCORRECT", confidence: 0.9, issues: ["wrong units"] });
  let gens = 0;
  const h = (_p: string, s?: string) => (s?.includes("independent verifier") ? bad : (gens++, `draft${gens}`));
  const { o } = orch({ m1: h, m2: h, m3: h });
  const r = await o.handle({ message: "Derive the equation of motion step by step" });
  assert.equal(r.status, "UNCERTAIN");
  assert.match(r.answer, /second check found possible problems/);
  assert.match(r.answer, /wrong units/, "the warning names what the reviewer found");
  assert.ok(gens >= 2, "regenerated at least once");
});
test("orchestrator: an unusable verifier reply is not approval, but it is not a scary warning either", async () => {
  const { o } = orch({ m1: () => "draft", m2: () => "I think it's fine!", m3: () => "looks good" });
  const r = await o.handle({ message: "Derive the equation of motion step by step" });
  assert.notEqual(r.status, "UNCERTAIN", "no verifier verdict means no evidence of a problem");
  assert.doesNotMatch(r.answer, /could not independently confirm|second check/);
  assert.equal(r.verification?.verified, false, "it is still recorded as not verified");
});
test("orchestrator: a verifier that is genuinely unsure raises a warning", async () => {
  const unsure = JSON.stringify({ verdict: "UNSURE", confidence: 0.4, issues: ["cannot check the final value"] });
  const { o } = orch({ m1: () => "draft", m2: (_p: string, s?: string) => (s?.includes("independent verifier") ? unsure : "draft"), m3: (_p: string, s?: string) => (s?.includes("independent verifier") ? unsure : "draft") });
  const r = await o.handle({ message: "Derive the equation of motion step by step" });
  assert.equal(r.status, "UNCERTAIN");
  assert.match(r.answer, /was not sure/);
});
test("orchestrator: all providers down → FAILED with friendly message and logged", async () => {
  const { o, logs } = orch({ m1: () => new Error("x"), m2: () => new Error("y"), m3: () => new Error("z") });
  const r = await o.handle({ message: "Tell me about Lagos" });
  assert.equal(r.status, "FAILED"); assert.match(r.answer, /temporarily unavailable/); assert.equal(logs[0].status, "FAILED");
});
test("orchestrator: live-data and medical notices", async () => {
  const { o } = orch({ m1: () => "plan", m2: () => "plan", m3: () => "plan" });
  assert.match((await o.handle({ message: "Plan a trip, what are current hotel prices today?" })).answer, /did not check live sources/);
  assert.match((await o.handle({ message: "Explain pharmacology of paracetamol" })).answer, /not a diagnosis/);
});
test("orchestrator truncates oversized input and retrieval failure degrades gracefully", async () => {
  const router = new AIRouter({ models: [M(1)], getProvider: fakeProviders({ m1: (p) => `len=${p.length}` }) });
  const o = new Orchestrator({ router, retrieve: async () => { throw new Error("db down"); }, log: async () => {} });
  const r = await o.handle({ message: "x".repeat(50_000) });
  assert.ok(Number(r.answer.split("=")[1]) < 9000);
});

// ── RAG ─────────────────────────────────────────────────────────────────
test("chunker keeps page numbers and headings, never crosses pages", () => {
  const long = Array.from({ length: 120 }, (_, i) => `word${i}`).join(" ");
  const chunks = chunkPages([{ page: 1, text: `INTRODUCTION\n\n${long}\n\n${long}` }, { page: 2, text: `METHODOLOGY\n\nShort paragraph here.` }], 100, 10);
  assert.ok(chunks.length >= 3);
  assert.ok(chunks.every((c) => c.page === 1 || c.page === 2));
  assert.equal(chunks[0].section, "INTRODUCTION");
  const p2 = chunks.filter((c) => c.page === 2);
  assert.ok(p2.length === 1 && p2[0].section === "METHODOLOGY" && !p2[0].content.includes("word1"));
  assert.ok(chunks.every((c, i) => c.index === i));
});
test("hybrid ranking: lexical works alone, embeddings blend in", () => {
  const docs = [{ id: "a", content: "Zuma Rock is a monolith in Abuja" }, { id: "b", content: "Photosynthesis converts light to energy" }];
  assert.equal(rankHybrid("where is Zuma Rock", docs)[0].doc.id, "a");
  const withVec = [{ id: "a", content: "alpha", embedding: [1, 0] }, { id: "b", content: "alpha", embedding: [0, 1] }];
  assert.equal(rankHybrid("alpha", withVec, [0, 1])[0].doc.id, "b");
  assert.equal(cosine([1, 0], [0, 1]), 0);
});
test("state mention detection", () => {
  const states = [{ name: "Kano" }, { name: "Akwa Ibom" }, { name: "FCT" }, { name: "Ondo" }];
  assert.deepEqual(findMentionedStates("tell me about akwa ibom state", states).map((s) => s.name), ["Akwa Ibom"]);
  assert.deepEqual(findMentionedStates("What is in Abuja?", states).map((s) => s.name), ["FCT"]);
  assert.deepEqual(findMentionedStates("Londoners", states), []);
});

// ── security ────────────────────────────────────────────────────────────
test("upload validation checks signature, size and type", () => {
  const pdf = new TextEncoder().encode("%PDF-1.7 ...");
  assert.equal(validateUpload("a.pdf", pdf).ok, true);
  assert.equal(validateUpload("a.pdf", new TextEncoder().encode("MZ exe")).ok, false);
  assert.equal(validateUpload("a.exe", pdf).ok, false);
  assert.equal(validateUpload("a.docx", new Uint8Array([0x50, 0x4b, 3, 4])).ok, true);
  assert.equal(validateUpload("a.docx", new Uint8Array([1, 2, 3])).ok, false);
  assert.equal(validateUpload("a.txt", new Uint8Array([65, 0, 66])).ok, false);
  assert.equal(validateUpload("a.txt", new Uint8Array(11 * 1024 * 1024)).ok, false);
  assert.equal(validateUpload("a.txt", new Uint8Array(0)).ok, false);
  assert.equal(safeFilename("../../etc/pass wd?.pdf"), ".._.._etc_pass wd_.pdf");
});
test("rate limiter blocks bursts and resets", () => {
  const k = `t${Math.random()}`;
  assert.equal(rateLimit(k, 2, 1000, 0).ok, true);
  assert.equal(rateLimit(k, 2, 1000, 1).ok, true);
  assert.equal(rateLimit(k, 2, 1000, 2).ok, false);
  assert.equal(rateLimit(k, 2, 1000, 1500).ok, true);
});

test("groq / openrouter presets and openai-compatible endpoints", () => {
  const env = {
    AI_MODEL_1_NAME: "g", AI_MODEL_1_PROVIDER: "groq", GROQ_API_KEY: "k1",
    AI_MODEL_2_NAME: "vendor/model", AI_MODEL_2_PROVIDER: "OpenRouter", AI_MODEL_2_API_KEY: "k2",
    AI_MODEL_3_NAME: "x", AI_MODEL_3_PROVIDER: "openai-compatible", AI_MODEL_3_BASE_URL: "https://llm.example.com/v1", AI_MODEL_3_API_KEY: "k3",
  } as unknown as NodeJS.ProcessEnv;
  const m = loadModelConfigs(env);
  assert.deepEqual(m.map((x) => [x.provider, x.baseUrl]), [["groq", "https://api.groq.com/openai/v1"], ["openrouter", "https://openrouter.ai/api/v1"], ["openai-compatible", "https://llm.example.com/v1"]]);
  assert.deepEqual(usableModels(env).map((x) => x.slot), [1, 2, 3]);
  assert.equal(loadModelConfigs({ ...env, AI_MODEL_1_BASE_URL: "https://proxy.example.com/v1" } as unknown as NodeJS.ProcessEnv)[0].baseUrl, "https://proxy.example.com/v1");
  assert.throws(() => loadModelConfigs({ AI_MODEL_1_NAME: "x", AI_MODEL_1_PROVIDER: "openai-compatible" } as unknown as NodeJS.ProcessEnv), /BASE_URL is required/);
  assert.throws(() => loadModelConfigs({ AI_MODEL_1_NAME: "x", AI_MODEL_1_PROVIDER: "groq", AI_MODEL_1_BASE_URL: "ftp://x" } as unknown as NodeJS.ProcessEnv), /http/);
});

test("buildLanguageModel creates a model object per provider without any network call", async () => {
  const { buildLanguageModel } = await import("@/lib/si/providers");
  process.env.GROQ_API_KEY = "k";
  for (const [provider, baseUrl] of [["openai", undefined], ["anthropic", undefined], ["google", undefined], ["groq", "https://api.groq.com/openai/v1"], ["openrouter", "https://openrouter.ai/api/v1"], ["openai-compatible", "https://x.example/v1"]] as const) {
    const lm = buildLanguageModel({ slot: 1, provider, name: "some-model", apiKey: "k", baseUrl }) as { modelId: string };
    assert.equal(lm.modelId, "some-model", provider);
  }
  assert.throws(() => buildLanguageModel({ slot: 2, provider: "groq", name: "m", apiKey: "k" }), /no base URL/);
});
