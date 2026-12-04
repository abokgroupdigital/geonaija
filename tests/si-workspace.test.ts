import { test } from "node:test";
import assert from "node:assert/strict";
import { classifyAiError, redact, userFacingFailure } from "@/lib/si/errors";
import { AIRouter, AIUnavailableError } from "@/lib/si/router";
import { loadModelConfigs, parseCapabilities, validateModelConfigs } from "@/lib/si/config";
import { buildTripBudget, renderTripBudgetTable, spreadExactly } from "@/lib/travel/budget";
import { parseBudgetNaira, parseDays, parseTravellers } from "@/lib/travel/parse";
import { titleFromMessage, cleanTitle } from "@/lib/si/title";
import { sanitizeBlocks } from "@/lib/si/blocks";
import { classify } from "@/lib/si/classifier";
import { Orchestrator, provenanceNote, stripUnverifiedReferences } from "@/lib/si/orchestrator";
import { decodeImage, sniffImageType } from "@/lib/si/upload-image";
import { isAnonId, newAnonId, ownerKeyFor } from "@/lib/si/conversations";
import type { AIModelConfig, AIProvider, AIRequest } from "@/lib/si/types";

const M = (slot: 1 | 2 | 3, extra: Partial<AIModelConfig> = {}): AIModelConfig => ({ slot, provider: "openai", name: `m${slot}`, ...extra });
type H = (req: AIRequest, call: number) => string | Error;
function providers(handlers: Record<string, H>, calls: Record<string, number> = {}): (id: AIModelConfig["provider"]) => AIProvider {
  return (id) => ({
    id,
    async generate(model, req) {
      calls[model.name] = (calls[model.name] ?? 0) + 1;
      const out = handlers[model.name]?.(req, calls[model.name]);
      if (out === undefined) throw new Error("no handler");
      if (out instanceof Error) throw out;
      return { text: out, inputTokens: 1, outputTokens: 1 };
    },
  });
}
const httpErr = (status: number, msg = "x") => Object.assign(new Error(msg), { statusCode: status });
const noSleep = async () => {};

// ── error classification ─────────────────────────────────────────────
test("errors: kinds and retry decisions", () => {
  assert.equal(classifyAiError(httpErr(429, "Rate limit reached")).kind, "rate_limit");
  assert.equal(classifyAiError(httpErr(429)).retryable, true);
  assert.equal(classifyAiError(httpErr(401, "Invalid API key")).kind, "auth");
  assert.equal(classifyAiError(httpErr(401)).retryable, false);
  assert.equal(classifyAiError(httpErr(404, "model not found")).kind, "model_not_found");
  assert.equal(classifyAiError(httpErr(413, "Request too large")).kind, "too_large");
  assert.equal(classifyAiError(httpErr(503, "overloaded")).kind, "overloaded");
  assert.equal(classifyAiError(Object.assign(new Error("The operation timed out"), { name: "TimeoutError" })).kind, "timeout");
  assert.equal(classifyAiError(new Error("fetch failed: ECONNRESET")).kind, "network");
  assert.equal(classifyAiError(new Error("???")).kind, "unknown");
});
test("errors: credentials never survive redact()", () => {
  const dirty = "401 for https://x.test/v1?key=AIzaSyA1234567890abcdefghijk&alt=json with Authorization: Bearer gsk_abcdefghijklmnop1234 and api_key: sk-proj-ABCDEFGHIJ123456";
  const clean = redact(dirty);
  for (const secret of ["AIzaSyA1234567890abcdefghijk", "gsk_abcdefghijklmnop1234", "sk-proj-ABCDEFGHIJ123456"]) assert.ok(!clean.includes(secret), clean);
});
test("errors: user message always says why, and keeps the phrase the UI relies on", () => {
  for (const kinds of [["rate_limit"], ["timeout"], ["auth"], ["model_not_found"], ["unknown"]] as const) assert.match(userFacingFailure([...kinds]), /temporarily unavailable/);
  assert.match(userFacingFailure(["rate_limit"]), /rate limit/);
  assert.match(userFacingFailure(["auth"]), /configuration/);
});

// ── router: fallback, retry, budget, capabilities ────────────────────
test("router: falls through to the next provider and preserves the request", async () => {
  const seen: string[] = [];
  const r = new AIRouter({ models: [M(1), M(2)], sleep: noSleep, getProvider: providers({ m1: () => httpErr(500, "down"), m2: (q) => (seen.push(q.prompt), "from-2") }) });
  const out = await r.generate({ prompt: "ORIGINAL QUESTION + CONTEXT" });
  assert.equal(out.text, "from-2"); assert.equal(out.usedFallback, true);
  assert.deepEqual(seen, ["ORIGINAL QUESTION + CONTEXT"]);
});
test("router: a single usable model gets exactly one retry on a transient error (the likely cause of the travel failure)", async () => {
  const calls: Record<string, number> = {};
  const r = new AIRouter({ models: [M(1)], sleep: noSleep, getProvider: providers({ m1: (_q, n) => (n === 1 ? httpErr(429, "rate limit") : "second time lucky") }, calls) });
  const out = await r.generate({ prompt: "x" });
  assert.equal(out.text, "second time lucky"); assert.equal(calls.m1, 2);
});
test("router: never retries a non-transient error, and never loops", async () => {
  const calls: Record<string, number> = {};
  const auth = new AIRouter({ models: [M(1)], sleep: noSleep, getProvider: providers({ m1: () => httpErr(401, "bad key") }, calls) });
  await assert.rejects(auth.generate({ prompt: "x" }), (e: unknown) => e instanceof AIUnavailableError && e.kinds.includes("auth"));
  assert.equal(calls.m1, 1);
  const c2: Record<string, number> = {};
  const always = new AIRouter({ models: [M(1), M(2)], sleep: noSleep, getProvider: providers({ m1: () => httpErr(429, "rate limit"), m2: () => httpErr(503, "overloaded") }, c2) });
  await assert.rejects(always.generate({ prompt: "x" }), AIUnavailableError);
  assert.deepEqual(c2, { m1: 2, m2: 2 }); // at most two attempts per model
});
test("router: total time budget is respected (attempt timeouts shrink, late attempts are skipped)", async () => {
  let t = 0; const timeouts: number[] = [];
  const r = new AIRouter({
    models: [M(1), M(2), M(3)], budgetMs: 50_000, now: () => t, sleep: noSleep,
    getProvider: providers({ m1: (q) => (timeouts.push(q.timeoutMs!), (t += 40_000), Object.assign(new Error("timed out"), { name: "TimeoutError" })), m2: (q) => (timeouts.push(q.timeoutMs!), (t += 9_000), new Error("slow")), m3: () => "never reached" }),
  });
  await assert.rejects(r.generate({ prompt: "x" }), AIUnavailableError);
  assert.equal(timeouts[0], 40_000); assert.ok(timeouts[1] <= 9_500, `second attempt limited to what is left: ${timeouts[1]}`);
});
test("router: declared capabilities reorder models; undeclared ones are never assumed", async () => {
  const r = new AIRouter({ models: [M(1), M(2, { capabilities: ["math"] }), M(3)], getProvider: providers({}) });
  assert.deepEqual(r.order([1, 2, 3], ["math"]).map((m) => m.slot), [2, 1, 3]);
  assert.deepEqual(r.order([1, 2, 3], ["vision"]).map((m) => m.slot), [1, 2, 3]);
});
test("router: pictures only go to vision-capable models", async () => {
  const img = [{ mediaType: "image/png", data: new Uint8Array([1]) }];
  const none = new AIRouter({ models: [M(1)], getProvider: providers({ m1: () => "x" }) });
  await assert.rejects(none.generate({ prompt: "what is this?", images: img }), /can read images/);
  const some = new AIRouter({ models: [M(1), M(2, { capabilities: ["vision"] })], getProvider: providers({ m1: () => "blind", m2: () => "sees" }) });
  assert.equal((await some.generate({ prompt: "p", images: img }, [1])).text, "sees");
});

// ── config ───────────────────────────────────────────────────────────
test("config: capabilities are explicit; only documented provider defaults apply; env names unchanged", () => {
  assert.deepEqual(parseCapabilities("math, CODE, nonsense", "groq"), ["math", "code"]);
  assert.deepEqual(parseCapabilities(undefined, "google"), ["vision"]);
  const env = { AI_MODEL_1_PROVIDER: "google", AI_MODEL_1_NAME: "gemini-x", AI_MODEL_1_API_KEY: "k", AI_MODEL_2_PROVIDER: "groq", AI_MODEL_2_NAME: "llama-x", AI_MODEL_2_API_KEY: "k2", AI_MODEL_2_CAPABILITIES: "fast,math" } as unknown as NodeJS.ProcessEnv;
  const m = loadModelConfigs(env);
  assert.deepEqual(m.map((x) => [x.slot, x.provider, x.name]), [[1, "google", "gemini-x"], [2, "groq", "llama-x"]]);
  assert.deepEqual(m[1].capabilities, ["fast", "math"]);
});
test("config validation reports problems without leaking keys", () => {
  const env = { AI_MODEL_1_PROVIDER: "gemini", AI_MODEL_1_NAME: "x", AI_MODEL_2_PROVIDER: "openrouter", AI_MODEL_2_NAME: "no-slash", AI_MODEL_2_API_KEY: "SECRET-KEY-VALUE" } as unknown as NodeJS.ProcessEnv;
  const v = validateModelConfigs(env);
  const text = JSON.stringify(v);
  assert.ok(!text.includes("SECRET-KEY-VALUE"));
  assert.ok(v.issues.some((i) => i.slot === 1 && i.level === "error" && /not one of/.test(i.message)));
  assert.ok(v.issues.some((i) => i.slot === 2 && /vendor\/model/.test(i.message)));
  assert.ok(v.issues.some((i) => /no provider fallback/.test(i.message)));
});

// ── travel numbers ───────────────────────────────────────────────────
test("travel parsing handles the Taraba request and common Nigerian money formats", () => {
  const t = "Plan a four-day trip around Taraba State with a budget of ₦300,000.";
  assert.equal(parseDays(t), 4); assert.equal(parseBudgetNaira(t), 300_000);
  assert.equal(parseBudgetNaira("under N250,000"), 250_000); assert.equal(parseBudgetNaira("about 300k naira"), 300_000);
  assert.equal(parseBudgetNaira("₦1.5m"), 1_500_000); assert.equal(parseBudgetNaira("no money mentioned"), null);
  assert.equal(parseDays("a 3 night stay"), 4); assert.equal(parseDays("a weekend in Jos"), 2);
  assert.equal(parseTravellers("for 3 people"), 3); assert.equal(parseTravellers("a solo trip"), 1);
});
test("trip budget: every row, column and the grand total add up exactly, for many shapes", () => {
  for (const days of [1, 2, 3, 4, 5, 7, 14, 30]) for (const total of [50_001, 300_000, 777_777, 1_234_567]) for (const style of ["budget", "standard", "comfort"] as const) {
    const b = buildTripBudget({ totalNaira: total, days, style });
    assert.equal(b.grandTotal, total, `${days}d ${total} ${style}`);
    for (const r of b.rows) assert.equal(r.perDay.reduce((a, c) => a + c, 0), r.total);
    for (let d = 0; d < days; d++) assert.equal(b.dayTotals[d], b.rows.reduce((a, r) => a + r.perDay[d], 0));
    assert.ok(b.rows.every((r) => r.perDay.every((v) => Number.isInteger(v) && v >= 0)));
  }
  assert.deepEqual(spreadExactly(10, [1, 1, 1]), [4, 3, 3]);
});
test("trip budget: 4 days = 3 nights of lodging; the table is Markdown with the exact total", () => {
  const b = buildTripBudget({ totalNaira: 300_000, days: 4 });
  const stay = b.rows.find((r) => r.category === "Accommodation")!;
  assert.deepEqual(stay.perDay.map((v) => v > 0), [true, true, true, false]);
  const table = renderTripBudgetTable(b);
  assert.match(table, /\| Category \| Day 1 \| Day 2 \| Day 3 \| Day 4 \| Total \|/); assert.match(table, /₦300,000/);
});

// ── titles, blocks, upload sniffing, ownership keys ──────────────────
test("titles are meaningful and deterministic", () => {
  assert.equal(titleFromMessage("Plan a four-day trip around Taraba State with a budget of ₦300,000."), "Four-Day Taraba Trip");
  assert.equal(titleFromMessage("Explain photosynthesis to a secondary school student."), "Photosynthesis to a secondary school student");
  assert.match(titleFromMessage("What is the capital of Nigeria?"), /capital of Nigeria/i);
  assert.ok(titleFromMessage("x ".repeat(100)).length <= 61);
  assert.equal(cleanTitle("  <b>Hi</b>\n there "), "bHi/b there");
});
test("stored blocks: unsafe or unattributed images are dropped", () => {
  const b = sanitizeBlocks({ images: [
    { url: "javascript:alert(1)", caption: "x", credit: "c" },
    { url: "https://upload.wikimedia.org/a.jpg", caption: "ok", credit: "Someone / Wikimedia Commons", license: "CC BY-SA 4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:A.jpg", origin: "commons" },
    { url: "https://upload.wikimedia.org/b.jpg", caption: "no credit", credit: "" },
    { url: "/images/states/x.jpg", caption: "own", credit: "GeoNaija" },
    { url: "/images/../etc/passwd.jpg", caption: "bad", credit: "x" },
  ] });
  assert.deepEqual(b?.images?.map((i) => i.caption), ["ok", "own"]);
  assert.equal(sanitizeBlocks("nope"), null);
});
test("image upload is validated by bytes, not by declared type", () => {
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]).toString("base64");
  assert.equal(decodeImage(png)?.mediaType, "image/png");
  assert.equal(decodeImage(Buffer.from("<svg onload=alert(1)>").toString("base64")), null);
  assert.equal(decodeImage("!!!not base64!!!"), null);
  assert.equal(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
});
test("owner keys: signed-in beats anonymous; anonymous ids are unguessable-shaped", () => {
  assert.equal(ownerKeyFor("p1", "anonXXXX"), "u:p1"); assert.equal(ownerKeyFor(null, null), null);
  const id = newAnonId(); assert.ok(isAnonId(id)); assert.equal(id.length, 32); assert.notEqual(id, newAnonId());
  assert.equal(isAnonId("short"), false); assert.equal(isAnonId("../../etc/passwd/../../../../x"), false);
});

// ── orchestrator: activities, honesty, trip budget ───────────────────
function orch(handler: H, retrieved: import("@/lib/si/types").ContextItem[] = []) {
  const prompts: string[] = []; const logs: import("@/lib/si/orchestrator").UsageRecord[] = [];
  const router = new AIRouter({ models: [M(1)], sleep: noSleep, getProvider: providers({ m1: (q, n) => (prompts.push(q.prompt), handler(q, n)) }) });
  return { o: new Orchestrator({ router, retrieve: async () => retrieved, log: async (r) => void logs.push(r) }), prompts, logs };
}
test("activities keep a conversation on its own agent (a short Trip follow-up stays travel; Learn may still use STEM)", () => {
  assert.equal(classify("make day 2 cheaper", { activity: "trip" }).agent, "travel");
  assert.equal(classify("make day 2 cheaper", { activity: "trip" }).task, "TRAVEL");
  assert.equal(classify("my methodology is a survey", { activity: "presentation" }).agent, "coach");
  assert.equal(classify("Calculate 12 * (3 + 4)", { activity: "learn" }).agent, "stem");
  assert.equal(classify("tell me something", { activity: "ask" }).agent, "knowledge");
});
test("Taraba trip: the budget table is computed by code and appended; the model is told not to write its own", async () => {
  const { o, prompts } = orch(() => "## Trip overview\nA plan.", [{ kind: "GEONAIJA_DATABASE", label: "Taraba State", text: "Capital: Jalingo." }]);
  const r = await o.handle({ message: "Plan a four-day trip around Taraba State with a budget of ₦300,000.", activity: "trip" });
  assert.equal(r.classification.task, "TRAVEL");
  assert.match(r.answer, /Budget plan \(estimates\)/); assert.match(r.answer, /\*\*₦300,000\*\*/); assert.match(r.answer, /planning allocations/);
  assert.match(prompts[0], /TRIP BUDGET \(final/);
  assert.match(r.blocks.notes!.join(" "), /GeoNaija database records/);
});
test("trip follow-ups reuse the budget from earlier in the same conversation", async () => {
  const { o } = orch(() => "ok");
  const r = await o.handle({ message: "make it more relaxed", activity: "trip", history: [{ role: "user", content: "Plan a 3-day trip to Jos with ₦150,000" }, { role: "assistant", content: "..." }] });
  assert.match(r.answer, /\*\*₦150,000\*\*/);
});
test("provenance is stated by code: never claims a database or external source that was not used", () => {
  assert.match(provenanceNote("GEONAIJA_KNOWLEDGE", [])!, /No GeoNaija database record matched.*not been independently verified/);
  assert.doesNotMatch(provenanceNote("GEONAIJA_KNOWLEDGE", [])!, /external sources \(listed/);
  assert.match(provenanceNote("GEONAIJA_KNOWLEDGE", [{ kind: "GEONAIJA_DATABASE", label: "x", text: "y" }])!, /GeoNaija database records/);
  assert.equal(provenanceNote("STEM_PROBLEM", []), null);
});
test("a model-invented References list is replaced unless a real source was supplied", () => {
  const fake = "Gold is found in Zamfara.\n\n## References\n1. Smith, J. (2019). Gold of Nigeria. Journal of Made Up Things.";
  assert.doesNotMatch(stripUnverifiedReferences(fake, []), /Smith/);
  assert.match(stripUnverifiedReferences(fake, []), /did not consult any external publication/);
  assert.match(stripUnverifiedReferences(fake, [{ kind: "USER_DOCUMENT", label: "paper.pdf", text: "t" }]), /Smith/);
});
test("failure: reason is logged (redacted) and shown; nothing is invented", async () => {
  const { o, logs } = orch(() => httpErr(429, "Rate limit reached for key=gsk_abcdefghijklmnop1234"));
  const r = await o.handle({ message: "Plan a trip to Jos with ₦100,000", activity: "trip" });
  assert.equal(r.status, "FAILED"); assert.deepEqual(r.failure?.kinds, ["rate_limit"]);
  assert.match(r.answer, /temporarily unavailable.*rate limit/); assert.equal(r.blocks.error, true);
  assert.match(logs[0].error!, /rate_limit/); assert.ok(!logs[0].error!.includes("gsk_abcdefghijklmnop1234"));
});
test("travel and research get large enough output budgets (the old flat 1000 tokens truncated itineraries)", async () => {
  let seen = 0;
  const router = new AIRouter({ models: [M(1)], getProvider: providers({ m1: (q) => ((seen = q.maxOutputTokens!), "ok") }) });
  const o = new Orchestrator({ router, retrieve: async () => [], log: async () => {} });
  await o.handle({ message: "Plan a four-day trip around Taraba State with a budget of ₦300,000.", activity: "trip" });
  assert.ok(seen >= 3000, String(seen));
});
test("images: found in parallel, attached as blocks, and a failing lookup never breaks the answer", async () => {
  const router = new AIRouter({ models: [M(1)], getProvider: providers({ m1: () => "text" }) });
  const img = { type: "image" as const, url: "https://upload.wikimedia.org/x.jpg", alt: "a", caption: "c", credit: "who / Wikimedia Commons", license: "CC BY 4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:x.jpg", origin: "commons" as const };
  const ok = new Orchestrator({ router, retrieve: async () => [], log: async () => {}, findImages: async () => [img] });
  assert.equal((await ok.handle({ message: "Tell me about the Mambilla Plateau", activity: "explore" })).blocks.images?.length, 1);
  const bad = new Orchestrator({ router, retrieve: async () => [], log: async () => {}, findImages: async () => { throw new Error("commons down"); } });
  const r = await bad.handle({ message: "Tell me about the Mambilla Plateau", activity: "explore" });
  assert.equal(r.status, "OK"); assert.equal(r.blocks.images, undefined);
});
