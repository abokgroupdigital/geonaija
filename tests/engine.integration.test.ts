/**
 * End-to-end tests of the update engine against a REAL PostgreSQL database
 * (fake AI models + fake web server). Skipped when DATABASE_URL is not set.
 *   DATABASE_URL=postgresql://... npm test
 */
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { AIRouter } from "@/lib/si/router";
import type { AIModelConfig, AIProvider } from "@/lib/si/types";

/**
 * SAFETY: these tests TRUNCATE tables. They only run against a database whose name contains
 * "test" (or when ALLOW_DESTRUCTIVE_TESTS=1 is set explicitly), so `npm test` can never wipe
 * a real database by accident.
 */
const dbName = (() => { try { return new URL(process.env.DATABASE_URL ?? "").pathname.replace("/", ""); } catch { return ""; } })();
const SAFE_DB = /test/i.test(dbName) || process.env.ALLOW_DESTRUCTIVE_TESTS === "1";
if (process.env.DATABASE_URL && !SAFE_DB) console.warn(`[engine tests] SKIPPED: database "${dbName}" is not a test database (name must contain "test").`);
const HAS_DB = Boolean(process.env.DATABASE_URL) && SAFE_DB;
const t = HAS_DB ? test : test.skip;

const PAGE = `<html><head><title>Official statement</title></head><body>
<p>The Governor of Kano State is Abba Yusuf.</p>
<p>Tourism in Lagos State includes the Lekki Conservation Centre and Badagry.</p></body></html>`;
const PAGE_CONFLICT = `<html><head><title>Other</title></head><body><p>The Governor of Kano State is Someone Else.</p></body></html>`;

type Verdict = "ACCEPT" | "REJECT";
function makeRouter(opts: { verdicts?: Record<number, Verdict>; extract?: (prompt: string) => unknown }) {
  const models: AIModelConfig[] = [1, 2, 3].map((slot) => ({ slot: slot as 1 | 2 | 3, provider: "openai", name: `m${slot}` }));
  const provider: AIProvider = {
    id: "openai",
    async generate(model, req) {
      if (req.system?.includes("extract structured facts")) {
        return { text: JSON.stringify(opts.extract ? opts.extract(req.prompt) : defaultExtract(req.prompt)), inputTokens: 1, outputTokens: 1 };
      }
      const d = opts.verdicts?.[model.slot] ?? "ACCEPT";
      return { text: JSON.stringify({ decision: d, confidence: 0.96, reason: "ok", evidence_supported: d === "ACCEPT", source_quality: "HIGH", contradiction_detected: false, needs_human_review: false }), inputTokens: 1, outputTokens: 1 };
    },
  };
  return new AIRouter({ models, getProvider: () => provider });
}
function defaultExtract(prompt: string) {
  const c: unknown[] = [];
  if (prompt.includes("Abba Yusuf") && prompt.includes("governorName")) c.push({ entity: "Kano", field: "governorName", value: "Abba Yusuf", quote: "The Governor of Kano State is Abba Yusuf" });
  if (prompt.includes("Lekki") && prompt.includes("touristAttractions")) c.push({ entity: "Lagos", field: "touristAttractions", value: ["Lekki Conservation Centre", "Badagry"], quote: "Tourism in Lagos State includes the Lekki Conservation Centre and Badagry" });
  if (prompt.includes("Someone Else")) c.push({ entity: "Kano", field: "governorName", value: "Someone Else", quote: "The Governor of Kano State is Someone Else" });
  return { candidates: c };
}
const fakeFetch = (pages: Record<string, string | number>): typeof fetch => (async (u: RequestInfo | URL) => {
  const url = u.toString();
  if (url.endsWith("/robots.txt")) return new Response("User-agent: *\nDisallow:", { headers: { "content-type": "text/plain" } });
  const key = Object.keys(pages).find((k) => url.includes(k));
  if (!key) return new Response("", { status: 404 });
  const v = pages[key];
  return typeof v === "number" ? new Response("denied", { status: v }) : new Response(v, { headers: { "content-type": "text/html" } });
}) as typeof fetch;

let prisma: typeof import("@/lib/prisma").default;
let engine: typeof import("@/lib/updater/engine");
let store: typeof import("@/lib/updater/store");

before(async () => {
  if (!HAS_DB) return;
  prisma = (await import("@/lib/prisma")).default;
  engine = await import("@/lib/updater/engine");
  store = await import("@/lib/updater/store");
});
after(async () => { if (HAS_DB) await prisma.$disconnect(); });

beforeEach(async () => {
  if (!HAS_DB) return;
  await prisma.$executeRawUnsafe('TRUNCATE update_cycles, data_sources, data_versions, audit_logs, states, resources RESTART IDENTITY CASCADE');
  const base = { capital: "x", geopoliticalZone: "NORTH_WEST" as const, dateCreated: "1967", population: 100, landAreaKm2: 10 };
  await prisma.state.create({ data: { ...base, id: "NG-KN", name: "Kano", governorName: "Old Governor" } });
  await prisma.state.create({ data: { ...base, id: "NG-LA", name: "Lagos", geopoliticalZone: "SOUTH_WEST", touristAttractions: ["Old Beach"] } });
  await prisma.dataSource.createMany({ data: [
    { name: "Gov source", url: "https://official.gov.ng/governors", sourceType: "HTML", authority: "OFFICIAL_GOVERNMENT", reliability: 0.95, allowedCategories: ["governors"], active: true },
    { name: "Tourism source", url: "https://official.gov.ng/tourism", sourceType: "HTML", authority: "OFFICIAL_GOVERNMENT", reliability: 0.95, allowedCategories: ["tourism"], active: true },
  ] });
});

const run = (o: Parameters<typeof engine.runUpdateCycle>[0] & { pages?: Record<string, string | number> }) =>
  engine.runUpdateCycle({ router: makeRouter({}), collectOptions: { fetchImpl: fakeFetch(o.pages ?? { "/governors": PAGE, "/tourism": PAGE }), sleep: async () => {}, maxRetries: 1 }, ...o });

t("DRY RUN shows proposed changes and modifies NO live data", async () => {
  const r = await run({ trigger: "MANUAL", dryRun: true });
  assert.equal(r.status, "COMPLETED");
  const gov = r.items.find((i) => i.field === "governorName")!, tour = r.items.find((i) => i.field === "touristAttractions")!;
  assert.equal(gov.action, "WOULD REQUIRE HUMAN REVIEW"); assert.equal(gov.risk, "HIGH"); assert.equal(gov.verifiers, "3/3 ACCEPT");
  assert.equal(tour.action, "WOULD AUTO-APPROVE");
  assert.equal(gov.oldValue, "Old Governor"); assert.equal(gov.proposedValue, "Abba Yusuf");
  assert.equal((await prisma.state.findUnique({ where: { id: "NG-KN" } }))!.governorName, "Old Governor");
  assert.deepEqual((await prisma.state.findUnique({ where: { id: "NG-LA" } }))!.touristAttractions, ["Old Beach"]);
  assert.equal(await prisma.dataVersion.count(), 0);
  assert.ok((await prisma.proposedChange.findMany()).every((c) => c.status === "DRY_RUN"));
  // dry-run changes can never be applied or reviewed
  await assert.rejects(store.applyChange(gov.changeId, "x", "x"), /Dry-run/);
  await assert.rejects(store.humanDecision(gov.changeId, "x", "APPROVE"), /Dry-run/);
});

t("real run: LOW risk 3/3 auto-applies with evidence + version; HIGH risk waits for a human", async () => {
  const r = await run({ trigger: "SCHEDULED" });
  assert.equal(r.items.find((i) => i.field === "touristAttractions")!.action, "AUTO-APPLIED");
  assert.equal(r.items.find((i) => i.field === "governorName")!.action, "QUEUED FOR HUMAN REVIEW");
  assert.deepEqual((await prisma.state.findUnique({ where: { id: "NG-LA" } }))!.touristAttractions, ["Lekki Conservation Centre", "Badagry"]);
  assert.equal((await prisma.state.findUnique({ where: { id: "NG-KN" } }))!.governorName, "Old Governor");

  // "Why did GeoNaija change this?" — full trace
  const v = (await prisma.dataVersion.findMany())[0];
  const why = await store.explainVersion(v.id);
  assert.equal(v.version, 1); assert.deepEqual(v.oldValue, ["Old Beach"]);
  assert.equal(why!.change!.snapshot!.source.name, "Tourism source");
  assert.equal(why!.change!.verifications.length, 3);
  assert.match(why!.change!.evidence, /Lekki Conservation Centre/);
  assert.equal(why!.change!.snapshot!.contentHash.length, 64);
  assert.equal(why!.change!.cycle.id, v.cycleId);
  assert.equal(why!.approvedBy, "system:auto-consensus");
});

t("human approval applies a HIGH-risk change; rollback restores it as a new version and keeps history", async () => {
  await run({ trigger: "SCHEDULED" });
  const change = (await prisma.proposedChange.findFirst({ where: { field: "governorName" } }))!;
  assert.equal(change.status, "NEEDS_HUMAN_REVIEW");
  const res = await store.humanDecision(change.id, "admin1", "APPROVE", "checked INEC");
  assert.deepEqual(res, { applied: true, version: 1 });
  assert.equal((await prisma.state.findUnique({ where: { id: "NG-KN" } }))!.governorName, "Abba Yusuf");
  assert.equal((await prisma.proposedChange.findUnique({ where: { id: change.id } }))!.status, "APPLIED");
  assert.equal(await prisma.reviewAction.count({ where: { changeId: change.id } }), 1);
  // cannot decide twice
  await assert.rejects(store.humanDecision(change.id, "admin1", "APPROVE"), /only NEEDS_HUMAN_REVIEW/);

  const v1 = (await prisma.dataVersion.findFirst({ where: { field: "governorName" } }))!;
  const rb = await store.rollbackVersion(v1.id, "admin1");
  assert.deepEqual(rb, { applied: true, version: 2 });
  assert.equal((await prisma.state.findUnique({ where: { id: "NG-KN" } }))!.governorName, "Old Governor");
  const versions = await prisma.dataVersion.findMany({ where: { field: "governorName" }, orderBy: { version: "asc" } });
  assert.equal(versions.length, 2); // history preserved, nothing deleted
  assert.equal(versions[1].rollbackOfId, v1.id); assert.equal(versions[1].newValue, "Old Governor");
  assert.equal((await prisma.proposedChange.findUnique({ where: { id: change.id } }))!.status, "ROLLED_BACK");
  assert.ok((await prisma.auditLog.findMany()).some((a) => a.action === "VERSION_ROLLED_BACK"));
  // rolling back v1 again is refused (not latest anymore)
  assert.match((await store.rollbackVersion(v1.id, "admin1") as { reason: string }).reason, /NOT_LATEST|STALE/);
});

t("rejecting leaves live data untouched", async () => {
  await run({ trigger: "SCHEDULED" });
  const change = (await prisma.proposedChange.findFirst({ where: { field: "governorName" } }))!;
  await store.humanDecision(change.id, "admin1", "REJECT", "wrong page");
  assert.equal((await prisma.state.findUnique({ where: { id: "NG-KN" } }))!.governorName, "Old Governor");
  assert.equal((await prisma.proposedChange.findUnique({ where: { id: change.id } }))!.status, "REJECTED");
});

t("change detection: an unchanged source is skipped on the next cycle", async () => {
  await run({ trigger: "SCHEDULED" });
  const again = await run({ trigger: "SCHEDULED" });
  assert.deepEqual(again.sources.map((s) => s.outcome), ["UNCHANGED", "UNCHANGED"]);
  assert.equal(again.items.length, 0);
  assert.equal(await prisma.sourceSnapshot.count(), 2);
});

t("2/3 ACCEPT on a LOW-risk change goes to human review, never auto-applies", async () => {
  const r = await engine.runUpdateCycle({ trigger: "SCHEDULED", router: makeRouter({ verdicts: { 3: "REJECT" } }), collectOptions: { fetchImpl: fakeFetch({ "/governors": PAGE, "/tourism": PAGE }), sleep: async () => {} } });
  const tour = r.items.find((i) => i.field === "touristAttractions")!;
  assert.equal(tour.verifiers, "2/3 ACCEPT"); assert.equal(tour.action, "QUEUED FOR HUMAN REVIEW");
  assert.deepEqual((await prisma.state.findUnique({ where: { id: "NG-LA" } }))!.touristAttractions, ["Old Beach"]);
});

t("a missing model slot (only 2 of 3 configured) can never auto-approve", async () => {
  const models: AIModelConfig[] = [1, 2].map((s) => ({ slot: s as 1 | 2, provider: "openai", name: `m${s}` }));
  const full = makeRouter({});
  const two = new AIRouter({ models, getProvider: () => ({ id: "openai", generate: (m, q) => (full as unknown as { opts: { getProvider: () => AIProvider } }).opts.getProvider().generate(m, q) }) });
  const r = await engine.runUpdateCycle({ trigger: "SCHEDULED", router: two, collectOptions: { fetchImpl: fakeFetch({ "/governors": PAGE, "/tourism": PAGE }), sleep: async () => {} } });
  assert.ok(r.items.length > 0 && r.items.every((i) => i.action !== "AUTO-APPLIED"));
});

t("failed sources (403 / timeout) are logged, never bypassed, and change nothing", async () => {
  const r = await run({ trigger: "SCHEDULED", pages: { "/governors": 403, "/tourism": 403 } });
  assert.equal(r.status, "FAILED"); assert.equal(r.items.length, 0);
  assert.ok(r.sources.every((s) => s.outcome.includes("ACCESS_DENIED")));
  const logs = await prisma.updateLog.findMany({ where: { level: "ERROR" } });
  assert.equal(logs.length, 2); assert.match(logs[0].message, /never bypasses/);
  assert.equal((await prisma.dataSource.findFirst({ where: { name: "Gov source" } }))!.lastSuccessAt, null);
  assert.ok((await prisma.dataSource.findFirst({ where: { name: "Gov source" } }))!.lastCheckedAt);
});

t("a hallucinated model extraction (quote not in source) is dropped before any verifier sees it", async () => {
  const router = makeRouter({ extract: () => ({ candidates: [{ entity: "Kano", field: "governorName", value: "Made Up", quote: "The Governor of Kano State is Made Up Person" }] }) });
  const r = await engine.runUpdateCycle({ trigger: "SCHEDULED", router, sourceName: "Gov source", collectOptions: { fetchImpl: fakeFetch({ "/governors": PAGE }), sleep: async () => {} } });
  assert.equal(r.items.length, 0); assert.equal(await prisma.proposedChange.count(), 0);
});

t("duplicate cycles are refused while one is running", async () => {
  await prisma.updateCycle.create({ data: { status: "RUNNING", trigger: "SCHEDULED", startedAt: new Date() } });
  await assert.rejects(run({ trigger: "SCHEDULED" }), /already running/);
  await run({ trigger: "MANUAL", dryRun: true }); // dry runs are allowed alongside
});

t("conflicting sources: second approval is blocked as STALE instead of overwriting", async () => {
  await prisma.dataSource.create({ data: { name: "Other gov source", url: "https://other.gov.ng/governors", sourceType: "HTML", authority: "OFFICIAL_GOVERNMENT", reliability: 0.9, allowedCategories: ["governors"], active: true } });
  await run({ trigger: "SCHEDULED", pages: { "official.gov.ng/governors": PAGE, "official.gov.ng/tourism": PAGE, "other.gov.ng": PAGE_CONFLICT } });
  const pending = await prisma.proposedChange.findMany({ where: { field: "governorName", status: "NEEDS_HUMAN_REVIEW" }, orderBy: { createdAt: "asc" } });
  assert.equal(pending.length, 2);
  assert.equal((await store.humanDecision(pending[0].id, "admin", "APPROVE") as { applied: boolean }).applied, true);
  const second = await store.humanDecision(pending[1].id, "admin", "APPROVE") as { applied: boolean; reason?: string };
  assert.equal(second.applied, false); assert.match(second.reason!, /STALE/);
  assert.equal((await prisma.proposedChange.findUnique({ where: { id: pending[1].id } }))!.status, "NEEDS_HUMAN_REVIEW");
  assert.equal(await prisma.dataVersion.count({ where: { field: "governorName" } }), 1);
});

t("apply is transactional: a failure leaves no partial state", async () => {
  await run({ trigger: "SCHEDULED" });
  const change = (await prisma.proposedChange.findFirst({ where: { field: "governorName" } }))!;
  await prisma.proposedChange.update({ where: { id: change.id }, data: { status: "APPROVED", proposedValue: 12345 } }); // invalid type for a string field
  const r = await store.applyChange(change.id, "x", "x");
  assert.equal(r.applied, false);
  assert.equal((await prisma.state.findUnique({ where: { id: "NG-KN" } }))!.governorName, "Old Governor");
  assert.equal(await prisma.dataVersion.count({ where: { field: "governorName" } }), 0);
});

t("fields outside the whitelist can never be applied", async () => {
  const cycle = await prisma.updateCycle.create({ data: { status: "COMPLETED", trigger: "MANUAL" } });
  const c = await prisma.proposedChange.create({ data: { cycleId: cycle.id, entityType: "State", entityId: "NG-KN", field: "name", oldValue: "Kano", proposedValue: "Hacked", evidence: "x", sourceUrls: [], status: "APPROVED", sensitivity: "HIGH" } });
  await assert.rejects(store.applyChange(c.id, "x", "x"), /not updatable/);
  assert.equal((await prisma.state.findUnique({ where: { id: "NG-KN" } }))!.name, "Kano");
});

t("pause → resume continues only unprocessed sources; cancel stops a cycle", async () => {
  const paused = await run({ trigger: "MANUAL", dryRun: true, timeBudgetMs: -1 }); // budget already exhausted → pauses immediately
  assert.equal(paused.status, "PAUSED");
  const resumed = await engine.runUpdateCycle({ trigger: "MANUAL", resumeCycleId: paused.cycleId, dryRun: true, router: makeRouter({}), collectOptions: { fetchImpl: fakeFetch({ "/governors": PAGE, "/tourism": PAGE }), sleep: async () => {} } });
  assert.equal(resumed.status, "COMPLETED"); assert.equal(resumed.items.length, 2);
  const c = await prisma.updateCycle.create({ data: { status: "RUNNING", trigger: "MANUAL" } });
  assert.equal(await engine.cancelCycle(c.id, "admin"), true);
  assert.equal((await prisma.updateCycle.findUnique({ where: { id: c.id } }))!.status, "CANCELLED");
});

t("scheduler: runs when due, then waits out the 6-month interval", async () => {
  const deps = { router: makeRouter({}), collectOptions: { fetchImpl: fakeFetch({ "/governors": PAGE, "/tourism": PAGE }), sleep: async () => {} } };
  const first = await engine.runScheduledIfDue({ now: new Date("2026-11-06T00:00:00Z"), ...deps });
  assert.equal(first.started, true);
  const second = await engine.runScheduledIfDue({ now: new Date("2027-02-01T00:00:00Z"), ...deps });
  assert.equal(second.started, false);
  assert.match((second as { reason: string }).reason, /Not due/);
});

t("a cycle that could not do any work is FAILED and retried next check, not COMPLETED for six months", async () => {
  const down: AIProvider = { id: "openai", async generate() { throw Object.assign(new Error("429 rate limit"), { statusCode: 429 }); } };
  const models: AIModelConfig[] = [1, 2, 3].map((slot) => ({ slot: slot as 1 | 2 | 3, provider: "openai", name: `m${slot}` }));
  const downRouter = new AIRouter({ models, getProvider: () => down, budgetMs: 1000 });
  const collectOptions = { fetchImpl: fakeFetch({ "/governors": PAGE, "/tourism": PAGE }), sleep: async () => {}, maxRetries: 1 };

  const r1 = await engine.runScheduledIfDue({ router: downRouter, collectOptions });
  assert.equal(r1.started, true);
  assert.equal((r1 as { report: { status: string } }).report.status, "FAILED", "AI outage must not count as a completed cycle");
  // one week later the scheduler tries again (and succeeds now that the AI is back)
  const r2 = await engine.runScheduledIfDue({ router: makeRouter({}), collectOptions, now: new Date(Date.now() + 7 * 86400_000) });
  assert.equal(r2.started, true);
  assert.equal((r2 as { report: { status: string } }).report.status, "COMPLETED");
  // ...and only now does the six-month wait begin
  const r3 = await engine.runScheduledIfDue({ router: makeRouter({}), collectOptions, now: new Date(Date.now() + 14 * 86400_000) });
  assert.equal(r3.started, false);
});

t("an empty source registry fails the cycle with a clear reason instead of completing it", async () => {
  await prisma.dataSource.updateMany({ data: { active: false } });
  const r = await engine.runScheduledIfDue({ router: makeRouter({}), collectOptions: { fetchImpl: fakeFetch({}), sleep: async () => {}, maxRetries: 1 } });
  assert.equal((r as { report: { status: string } }).report.status, "FAILED");
  const cyc = await prisma.updateCycle.findFirst({ orderBy: { createdAt: "desc" } });
  assert.match(cyc!.error ?? "", /No active approved sources/);
  assert.equal((await engine.runScheduledIfDue({ router: makeRouter({}), collectOptions: { fetchImpl: fakeFetch({}), sleep: async () => {}, maxRetries: 1 }, now: new Date(Date.now() + 7 * 86400_000) })).started, true, "retried the next week");
});
