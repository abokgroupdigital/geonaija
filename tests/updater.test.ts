import { test } from "node:test";
import assert from "node:assert/strict";
import { decideConsensus } from "@/lib/updater/consensus";
import type { VerifierOutput } from "@/lib/updater/verifier-schema";
import { VerifierOutputSchema } from "@/lib/updater/verifier-schema";
import { classifyRisk, coerceValue, fieldsForCategories, getFieldPolicy } from "@/lib/updater/policy";
import { planApply, planRollback } from "@/lib/updater/versioning";
import { quoteInText, validateCandidates } from "@/lib/updater/extract";
import { collect, CollectError, htmlToText, robotsAllows } from "@/lib/updater/collector";
import { contentHash } from "@/lib/updater/hash";
import { addMonths, isUpdateDue, intervalMonths } from "@/lib/updater/schedule";

const ok = (o: Partial<VerifierOutput> = {}): VerifierOutput => ({ decision: "ACCEPT", confidence: 0.95, reason: "supported", evidence_supported: true, source_quality: "HIGH", contradiction_detected: false, needs_human_review: false, ...o });
const bad = (o: Partial<VerifierOutput> = {}) => ok({ decision: "REJECT", evidence_supported: false, ...o });
const base = { sensitivity: "LOW" as const, evidenceQuoteFound: true, sourceReliability: 0.95 };

// ── consensus ───────────────────────────────────────────────────────────
test("3/3 ACCEPT on LOW risk with strong evidence → AUTO_APPROVED", () => {
  const r = decideConsensus({ ...base, results: [ok(), ok(), ok()] });
  assert.equal(r.status, "AUTO_APPROVED"); assert.equal(r.label, "3/3 ACCEPT");
});
test("MEDIUM risk never auto-approves by default (matches spec dry-run example)", () => {
  const r = decideConsensus({ ...base, sensitivity: "MEDIUM", results: [ok(), ok(), ok()] });
  assert.equal(r.status, "NEEDS_HUMAN_REVIEW");
});
test("HIGH risk always needs a human, even at 3/3", () => {
  assert.equal(decideConsensus({ ...base, sensitivity: "HIGH", results: [ok(), ok(), ok()] }).status, "NEEDS_HUMAN_REVIEW");
  assert.equal(decideConsensus({ ...base, sensitivity: "HIGH", results: [bad(), bad(), bad()] }).status, "REJECTED");
});
test("2/3 → human review; 1/3 with two rejects → rejected; 0/3 → rejected", () => {
  assert.equal(decideConsensus({ ...base, results: [ok(), ok(), bad()] }).status, "NEEDS_HUMAN_REVIEW");
  assert.equal(decideConsensus({ ...base, results: [ok(), bad(), bad()] }).status, "REJECTED");
  assert.equal(decideConsensus({ ...base, results: [bad(), bad(), bad()] }).status, "REJECTED");
  assert.equal(decideConsensus({ ...base, results: [ok(), ok(), ok({ decision: "UNSURE" })] }).status, "NEEDS_HUMAN_REVIEW");
});
test("a single AI can never silently override the others", () => {
  assert.notEqual(decideConsensus({ ...base, results: [ok(), bad(), bad()] }).status, "AUTO_APPROVED");
  assert.notEqual(decideConsensus({ ...base, results: [ok(), ok(), null] }).status, "AUTO_APPROVED");
});
test("missing evidence is rejected regardless of unanimous agreement", () => {
  assert.equal(decideConsensus({ ...base, evidenceQuoteFound: false, results: [ok(), ok(), ok()] }).status, "REJECTED");
});
test("any contradiction / human-review flag / weak source / low confidence blocks auto-approval", () => {
  for (const tweak of [{ contradiction_detected: true }, { needs_human_review: true }, { source_quality: "MEDIUM" as const }, { confidence: 0.6 }, { evidence_supported: false }]) {
    assert.equal(decideConsensus({ ...base, results: [ok(), ok(), ok(tweak)] }).status, "NEEDS_HUMAN_REVIEW", JSON.stringify(tweak));
  }
  assert.equal(decideConsensus({ ...base, sourceReliability: 0.5, results: [ok(), ok(), ok()] }).status, "NEEDS_HUMAN_REVIEW");
});
test("failed verifiers (null) and unconfigured slots are never counted as approval", () => {
  assert.equal(decideConsensus({ ...base, results: [null, null, null] }).status, "REJECTED");
  assert.equal(decideConsensus({ ...base, results: [ok(), null, null] }).status, "NEEDS_HUMAN_REVIEW");
});
test("verifier output schema is strict", () => {
  assert.equal(VerifierOutputSchema.safeParse(ok()).success, true);
  assert.equal(VerifierOutputSchema.safeParse({ ...ok(), confidence: 1.5 }).success, false);
  assert.equal(VerifierOutputSchema.safeParse({ ...ok(), decision: "MAYBE" }).success, false);
  assert.equal(VerifierOutputSchema.safeParse({ decision: "ACCEPT" }).success, false);
});

// ── risk + field policy ─────────────────────────────────────────────────
test("risk classification follows the spec", () => {
  assert.equal(classifyRisk("State", "governorName"), "HIGH");
  assert.equal(classifyRisk("State", "population"), "MEDIUM");
  assert.equal(classifyRisk("State", "tourismOverview"), "LOW");
  assert.equal(classifyRisk("State", "id"), "HIGH"); // unknown ⇒ HIGH
  assert.equal(getFieldPolicy("State", "id"), null);
  assert.deepEqual(fieldsForCategories("State", ["governors"]), ["governorName"]);
});
test("untrusted values are coerced/validated before they can touch the database", () => {
  assert.equal(coerceValue("State", "population", "4,248,400"), 4248400);
  assert.throws(() => coerceValue("State", "population", -5));
  assert.throws(() => coerceValue("State", "population", 1.5));
  assert.throws(() => coerceValue("State", "governorName", ""));
  assert.throws(() => coerceValue("State", "governorName", 42));
  assert.throws(() => coerceValue("State", "mainCrops", []));
  assert.throws(() => coerceValue("State", "slug", "x"), /not updatable/);
  assert.deepEqual(coerceValue("State", "mainCrops", [" yam ", "cassava"]), ["yam", "cassava"]);
});

// ── versioning / rollback / stale ───────────────────────────────────────
test("planApply refuses stale proposals and invalid values", () => {
  const p = { entityType: "State", field: "population", oldValue: 100, proposedValue: 200, latestVersion: 2 };
  assert.deepEqual(planApply({ ...p, currentValue: 100 }), { ok: true, newValue: 200, version: 3 });
  assert.equal((planApply({ ...p, currentValue: 150 }) as { reason: string }).reason, "STALE");
  assert.equal((planApply({ ...p, currentValue: 100, proposedValue: "abc" }) as { reason: string }).reason, "INVALID");
});
test("rollback restores old value as a NEW version, only for the latest version", () => {
  const target = { version: 3, oldValue: 100, newValue: 200 };
  assert.deepEqual(planRollback({ currentValue: 200, target, latestVersion: 3 }), { ok: true, restoreValue: 100, version: 4 });
  assert.equal((planRollback({ currentValue: 200, target, latestVersion: 4 }) as { reason: string }).reason, "NOT_LATEST");
  assert.equal((planRollback({ currentValue: 999, target, latestVersion: 3 }) as { reason: string }).reason, "STALE");
  assert.equal((planRollback({ currentValue: 200, target: { ...target, oldValue: null }, latestVersion: 3 }) as { reason: string }).reason, "NOT_APPLICABLE");
});

// ── candidate validation (anti-hallucination) ───────────────────────────
const states = [{ id: "s1", name: "Kano", governorName: "Old Gov", population: 1000 }, { id: "s2", name: "Lagos", governorName: "Same Gov", population: 5 }];
const text = "The Governor of Kano State is Abba Yusuf.\nLagos State governor: Same Gov. Kano population is 13,076,892.";
test("evidence quote must appear verbatim in the source", () => {
  assert.equal(quoteInText("governor  of kano state\nis Abba Yusuf", text), true);
  assert.equal(quoteInText("Kano's governor is Someone Else", text), false);
});
test("validateCandidates rejects hallucinated quotes, unknown entities, disallowed fields, no-ops and duplicates", () => {
  const raw = [
    { entity: "Kano", field: "governorName", value: "Abba Yusuf", quote: "The Governor of Kano State is Abba Yusuf" },
    { entity: "Kano", field: "governorName", value: "Abba Yusuf", quote: "The Governor of Kano State is Abba Yusuf" }, // duplicate
    { entity: "Kano", field: "population", value: "13,076,892", quote: "Kano population is 13,076,892" }, // field not allowed for this source
    { entity: "Lagos", field: "governorName", value: "Same Gov", quote: "Lagos State governor: Same Gov" }, // no change
    { entity: "Atlantis", field: "governorName", value: "X Y", quote: "The Governor of Kano State" },
    { entity: "Lagos", field: "governorName", value: "Invented Person", quote: "Lagos governor is Invented Person" }, // hallucinated quote
    { entity: "Lagos", field: "slug", value: "x", quote: "Lagos State governor: Same Gov" },
  ];
  const r = validateCandidates(raw, states, ["governorName"], text);
  assert.equal(r.accepted.length, 1);
  assert.equal(r.accepted[0].entityName, "Kano"); assert.equal(r.accepted[0].oldValue, "Old Gov");
  assert.deepEqual(r.skipped.map((s) => s.reason).sort(), ["duplicate candidate", "evidence quote not found in source", "field not allowed for this source", "field not allowed for this source", "no change", "unknown entity"].sort());
});

// ── collector ───────────────────────────────────────────────────────────
const res = (body: string, status = 200, type = "text/html", headers: Record<string, string> = {}) => new Response(body, { status, headers: { "content-type": type, ...headers } });
const noSleep = async () => {};
const routeFetch = (map: Record<string, () => Response | Promise<Response>>): typeof fetch => (async (u: RequestInfo | URL) => {
  const url = typeof u === "string" ? u : u.toString();
  const key = Object.keys(map).find((k) => url.endsWith(k));
  if (!key) return res("", 404);
  return map[key]();
}) as typeof fetch;

test("robots.txt parsing", () => {
  assert.equal(robotsAllows("User-agent: *\nDisallow: /private", "/private/x"), false);
  assert.equal(robotsAllows("User-agent: *\nDisallow: /private", "/public"), true);
  assert.equal(robotsAllows("User-agent: *\nDisallow: /\nAllow: /open", "/open/a"), true);
  assert.equal(robotsAllows("User-agent: geonaijadatabot\nDisallow: /\n\nUser-agent: *\nDisallow:", "/x"), false);
  assert.equal(robotsAllows("User-agent: *\nDisallow:", "/anything"), true);
});
test("collector fetches, strips markup and hashes stable text", async () => {
  const html = "<html><head><title>Gov list</title><script>evil()</script></head><body><p>Governor:   Abba</p></body></html>";
  const f = routeFetch({ "/robots.txt": () => res("User-agent: *\nDisallow:", 200, "text/plain"), "/page": () => res(html) });
  const d = await collect("https://example.gov.ng/page", { fetchImpl: f, sleep: noSleep });
  assert.equal(d.title, "Gov list"); assert.equal(d.text.includes("evil"), false); assert.match(d.text, /Governor: Abba/);
  const d2 = await collect("https://example.gov.ng/page", { fetchImpl: routeFetch({ "/page": () => res(html.replace("Governor:   Abba", "Governor: Abba")) }), sleep: noSleep });
  assert.equal(d.contentHash, d2.contentHash); // whitespace-only change ≠ content change
  assert.equal(contentHash("a  b"), contentHash("a b"));
  assert.notEqual(contentHash("a"), contentHash("b"));
});
test("collector respects robots.txt and never retries access-denied / CAPTCHA", async () => {
  await assert.rejects(collect("https://x.ng/private/a", { fetchImpl: routeFetch({ "/robots.txt": () => res("User-agent: *\nDisallow: /private", 200, "text/plain") }), sleep: noSleep }), (e: unknown) => e instanceof CollectError && e.kind === "ROBOTS");
  let calls = 0;
  await assert.rejects(collect("https://x.ng/p", { fetchImpl: routeFetch({ "/p": () => (calls++, res("no", 403)) }), sleep: noSleep }), (e: unknown) => e instanceof CollectError && e.kind === "ACCESS_DENIED");
  assert.equal(calls, 1);
  await assert.rejects(collect("https://x.ng/p", { fetchImpl: routeFetch({ "/p": () => res("<html>Please verify: captcha</html>") }), sleep: noSleep }), (e: unknown) => e instanceof CollectError && e.kind === "ACCESS_DENIED");
});
test("collector retries 429/5xx with backoff then succeeds, and gives up after max retries", async () => {
  let n = 0; const sleeps: number[] = [];
  const f = routeFetch({ "/p": () => (++n < 3 ? res("busy", n === 1 ? 429 : 503, "text/plain", n === 1 ? { "retry-after": "2" } : {}) : res("fine", 200, "text/plain")) });
  const d = await collect("https://x.ng/p", { fetchImpl: f, sleep: async (ms) => void sleeps.push(ms) });
  assert.equal(d.text, "fine"); assert.equal(n, 3); assert.equal(sleeps[0], 2000);
  let m = 0;
  await assert.rejects(collect("https://x.ng/p", { fetchImpl: routeFetch({ "/p": () => (m++, res("x", 500)) }), sleep: noSleep, maxRetries: 2 }), (e: unknown) => e instanceof CollectError && e.kind === "HTTP");
  assert.equal(m, 3);
});
test("collector handles timeouts, bad content types, oversize and bad URLs", async () => {
  const timeoutFetch = (async () => { const e = new Error("t"); e.name = "TimeoutError"; throw e; }) as typeof fetch;
  await assert.rejects(collect("https://x.ng/p", { fetchImpl: timeoutFetch, sleep: noSleep, maxRetries: 1 }), (e: unknown) => e instanceof CollectError && e.kind === "TIMEOUT");
  await assert.rejects(collect("https://x.ng/p", { fetchImpl: routeFetch({ "/p": () => res("x", 200, "application/zip") }), sleep: noSleep }), (e: unknown) => e instanceof CollectError && e.kind === "UNSUPPORTED");
  await assert.rejects(collect("https://x.ng/p", { fetchImpl: routeFetch({ "/p": () => res("x".repeat(100), 200, "text/plain") }), maxBytes: 10, sleep: noSleep }), (e: unknown) => e instanceof CollectError && e.kind === "TOO_LARGE");
  await assert.rejects(collect("ftp://x.ng/p"), (e: unknown) => e instanceof CollectError && e.kind === "UNSUPPORTED");
  await assert.rejects(collect("not a url"), CollectError);
  assert.equal(htmlToText("<p>a&amp;b</p>").text, "a&b");
});

// ── schedule ────────────────────────────────────────────────────────────
test("six-month schedule", () => {
  assert.equal(intervalMonths({} as NodeJS.ProcessEnv), 6);
  assert.equal(intervalMonths({ UPDATE_INTERVAL_MONTHS: "3" } as unknown as NodeJS.ProcessEnv), 3);
  assert.equal(intervalMonths({ UPDATE_INTERVAL_MONTHS: "abc" } as unknown as NodeJS.ProcessEnv), 6);
  assert.equal(addMonths(new Date("2026-08-31T00:00:00Z"), 6).toISOString().slice(0, 10), "2027-02-28");
  const last = new Date("2026-05-01T00:00:00Z");
  assert.equal(isUpdateDue(null, new Date(), 6), true);
  assert.equal(isUpdateDue(last, new Date("2026-10-31T00:00:00Z"), 6), false);
  assert.equal(isUpdateDue(last, new Date("2026-11-01T00:00:00Z"), 6), true);
});
