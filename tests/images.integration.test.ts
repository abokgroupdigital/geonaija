/** Photo proposal flow against a REAL PostgreSQL (fake Wikimedia). Runs only on a database whose name contains "test". */
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";

const dbName = (() => { try { return new URL(process.env.DATABASE_URL ?? "").pathname.replace("/", ""); } catch { return ""; } })();
const HAS_DB = Boolean(process.env.DATABASE_URL) && (/test/i.test(dbName) || process.env.ALLOW_DESTRUCTIVE_TESTS === "1");
const t = HAS_DB ? test : test.skip;

const hit = (title: string, desc: string, over: Record<string, unknown> = {}) => ({ title: `File:${title}`, index: 1, imageinfo: [{ thumburl: `https://upload.wikimedia.org/thumb/${title}`, url: `https://upload.wikimedia.org/${title}`, descriptionurl: `https://commons.wikimedia.org/wiki/File:${title}`, width: 2400, height: 1600, mime: "image/jpeg", extmetadata: { LicenseShortName: { value: "CC BY-SA 4.0" }, Artist: { value: "<a>Ngozi</a>" }, ImageDescription: { value: desc } }, ...over }] });
let calls: string[] = [];
let rateLimitFirst = false;
const fakeFetch = (async (u: RequestInfo | URL) => {
  const url = new URL(u.toString());
  const q = url.searchParams.get("gsrsearch") ?? "";
  calls.push(q);
  if (rateLimitFirst) { rateLimitFirst = false; return new Response("slow down", { status: 429 }); }
  let pages: unknown[] = [];
  if (/Zuma Rock/.test(q)) pages = [hit("Zuma Rock Abuja.jpg", "Zuma Rock in Niger State")];
  else if (/University of Testland/.test(q)) pages = [hit("University of Testland gate.jpg", "Main gate of the University of Testland", { mime: "image/jpeg" })];
  else if (/Niger State Nigeria/.test(q)) pages = [hit("Niger State landscape.jpg", "Landscape in Niger State, Nigeria")];
  else if (/Abba Kabir Yusuf/.test(q)) pages = [hit("Abba Kabir Yusuf Governor of Kano.jpg", "Governor Abba Kabir Yusuf, Nigeria", { width: 600, height: 800 }), hit("Abba Yusuf footballer.jpg", "Football in Spain")];
  else if (/Ghost Falls/.test(q)) pages = [hit("Ghost Falls.jpg", "Ghost Falls", { extmetadata: { LicenseShortName: { value: "CC BY-NC 4.0" }, Artist: { value: "X" } } })]; // not free → rejected
  return new Response(JSON.stringify({ query: { pages } }), { status: 200, headers: { "content-type": "application/json" } });
}) as typeof fetch;

let prisma: typeof import("@/lib/prisma").default;
let fetcher: typeof import("@/lib/images/fetcher");
before(async () => { if (!HAS_DB) return; prisma = (await import("@/lib/prisma")).default; fetcher = await import("@/lib/images/fetcher"); });
after(async () => { if (HAS_DB) await prisma.$disconnect(); });
beforeEach(async () => {
  if (!HAS_DB) return;
  calls = []; rateLimitFirst = false;
  await prisma.$executeRawUnsafe('TRUNCATE places, resources, states RESTART IDENTITY CASCADE');
  await prisma.state.create({ data: { id: "NG-NI", name: "Niger", capital: "Minna", geopoliticalZone: "NORTH_CENTRAL", dateCreated: "1976", population: 1, landAreaKm2: 1, touristAttractions: ["Zuma Rock", "Ghost Falls"], notableInstitutions: ["University of Testland", "Unknown College"], governorName: "Abba Kabir Yusuf" } });
});
const opts = { fetchImpl: fakeFetch, sleep: async () => {}, delayMs: 0 };

t("proposes free-licence photos as PENDING, finds nothing for the rest, and never auto-approves", async () => {
  const r = await fetcher.proposeImages({ ...opts, stateName: "Niger" });
  assert.equal(r.proposed, 4); // banner + governor + Zuma Rock + University of Testland
  assert.equal(r.noMatch, 3);  // Ghost Falls (non-free licence) + Unknown College (no result) + the Government House (this fake Commons has none)
  const places = await prisma.place.findMany({ orderBy: { name: "asc" } });
  assert.equal(places.length, 4); // every attraction/university registered as a place
  const zuma = places.find((p) => p.name === "Zuma Rock")!;
  assert.equal(zuma.imageStatus, "PENDING"); assert.equal(zuma.imageLicense, "CC BY-SA 4.0"); assert.equal(zuma.imageCredit, "Ngozi / Wikimedia Commons");
  assert.match(zuma.imageSourceUrl!, /commons\.wikimedia\.org\/wiki\/File:/);
  assert.equal(places.find((p) => p.name === "Ghost Falls")!.imageStatus, "NONE");
  assert.equal(places.find((p) => p.name === "Unknown College")!.imageUrl, null);
  const st = await prisma.state.findUnique({ where: { name: "Niger" } });
  assert.equal(st!.imageStatus, "PENDING");
  // governor: proposed for THIS governor, never auto-approved, namesake ignored
  assert.equal(st!.governorPhotoStatus, "PENDING"); assert.equal(st!.governorPhotoFor, "Abba Kabir Yusuf");
  assert.match(decodeURIComponent(st!.governorPhotoUrl!), /Abba Kabir Yusuf Governor of Kano/); assert.doesNotMatch(decodeURIComponent(st!.governorPhotoUrl!), /footballer/);
  assert.equal(st!.governorPhotoLicense, "CC BY-SA 4.0"); assert.equal(st!.governorPhotoCredit, "Ngozi / Wikimedia Commons");
});

t("a photo approved for the OLD governor is hidden when the governor changes, and a fresh one is proposed", async () => {
  const { governorPhotoVisible } = await import("@/lib/images/governor");
  await fetcher.proposeImages({ ...opts, kinds: ["GOVERNOR"] });
  await prisma.state.update({ where: { name: "Niger" }, data: { governorPhotoStatus: "APPROVED" } });
  let st = (await prisma.state.findUnique({ where: { name: "Niger" } }))!;
  assert.equal(governorPhotoVisible(st), true);
  // the update engine (or an admin) installs a new governor
  await prisma.state.update({ where: { name: "Niger" }, data: { governorName: "Someone New" } });
  st = (await prisma.state.findUnique({ where: { name: "Niger" } }))!;
  assert.equal(governorPhotoVisible(st), false, "old governor's face must not be shown for the new governor");
  calls = [];
  await fetcher.proposeImages({ ...opts, kinds: ["GOVERNOR"] });
  assert.ok(calls.some((q) => /Someone New/.test(q)), "the stale photo triggers a new lookup");
  assert.equal((await prisma.state.findUnique({ where: { name: "Niger" } }))!.governorPhotoFor, "Abba Kabir Yusuf"); // no match for the new name → old record untouched but hidden
});

t("re-running skips places that already have a proposal (no duplicate work or requests)", async () => {
  await fetcher.proposeImages({ ...opts });
  calls = [];
  const again = await fetcher.proposeImages({ ...opts });
  assert.equal(again.proposed, 0);
  assert.ok(again.skipped >= 3);
  assert.ok(calls.every((q) => /Ghost Falls|Unknown College|Government House/.test(q)), calls.join("|")); // only the three with no photo are searched again
});

t("dry run saves nothing — not even place rows", async () => {
  const r = await fetcher.proposeImages({ ...opts, dry: true });
  assert.equal(r.proposed, 4);
  assert.equal(await prisma.place.count(), 0);
  assert.equal((await prisma.state.findUnique({ where: { name: "Niger" } }))!.imageStatus, "NONE");
});

t("kind filter and limit are respected", async () => {
  const r = await fetcher.proposeImages({ ...opts, kinds: ["UNIVERSITY"] });
  assert.equal(await prisma.place.count({ where: { kind: "ATTRACTION" } }), 0);
  assert.equal(r.proposed, 1);
  await prisma.$executeRawUnsafe('TRUNCATE places');
  calls = [];
  await fetcher.proposeImages({ ...opts, limit: 1 });
  assert.ok(calls.length <= 2, `limit 1 should make at most 1 item's searches, got ${calls.length}`);
});

t("rate limiting (HTTP 429) is retried with backoff and then succeeds; hard failures are counted, not fatal", async () => {
  rateLimitFirst = true;
  const sleeps: number[] = [];
  const r = await fetcher.proposeImages({ ...opts, sleep: async (ms) => void sleeps.push(ms), kinds: ["BANNER"] });
  assert.equal(r.proposed, 1); assert.ok(sleeps.includes(1500));
  const dead = (async () => new Response("no", { status: 403 })) as typeof fetch;
  const r2 = await fetcher.proposeImages({ fetchImpl: dead, sleep: async () => {}, delayMs: 0, retryRejected: true, kinds: ["ATTRACTION"] });
  assert.equal(r2.proposed, 0); assert.ok(r2.errors >= 1);
});

t("rejected photos are not re-proposed unless asked", async () => {
  await fetcher.proposeImages({ ...opts, kinds: ["ATTRACTION"] });
  await prisma.place.updateMany({ where: { name: "Zuma Rock" }, data: { imageStatus: "REJECTED" } });
  calls = [];
  await fetcher.proposeImages({ ...opts, kinds: ["ATTRACTION"] });
  assert.ok(!calls.some((q) => /Zuma Rock/.test(q)));
  const r = await fetcher.proposeImages({ ...opts, kinds: ["ATTRACTION"], retryRejected: true });
  assert.ok(calls.some((q) => /Zuma Rock/.test(q))); assert.equal(r.proposed, 1);
});

t("Government House: the right building is proposed as PENDING (never approved); a Government House elsewhere is not", async () => {
  const f = (async (u: RequestInfo | URL) => {
    const q = new URL(u.toString()).searchParams.get("gsrsearch") ?? "";
    const pages = /Government House Minna/.test(q)
      ? [hit("Government House Sydney.jpg", "Government House, Sydney, Australia"), hit("Government House Minna.jpg", "Government House in Minna, Niger State, Nigeria")]
      : [];
    return new Response(JSON.stringify({ query: { pages } }), { status: 200, headers: { "content-type": "application/json" } });
  }) as typeof fetch;
  const r = await fetcher.proposeImages({ ...opts, fetchImpl: f, kinds: ["GOVERNMENT_HOUSE"] });
  assert.equal(r.proposed, 1);
  const st = (await prisma.state.findUnique({ where: { name: "Niger" } }))!;
  assert.equal(st.governmentHousePhotoStatus, "PENDING"); // a person approves it before it is shown
  assert.match(st.governmentHousePhotoSourceUrl ?? "", /Government House Minna/);
  assert.equal(st.governmentHousePhotoLicense, "CC BY-SA 4.0");
  assert.equal(st.governorPhotoStatus, "NONE"); // nothing else was touched
});

t("Government House: when only a Government House of another place exists, nothing is proposed", async () => {
  const f = (async () => new Response(JSON.stringify({ query: { pages: [hit("Government House Sydney.jpg", "Government House, Sydney, Australia")] } }), { status: 200, headers: { "content-type": "application/json" } })) as typeof fetch;
  const r = await fetcher.proposeImages({ ...opts, fetchImpl: f, kinds: ["GOVERNMENT_HOUSE"] });
  assert.equal(r.proposed, 0); assert.equal(r.noMatch, 1);
  assert.equal((await prisma.state.findUnique({ where: { name: "Niger" } }))!.governmentHousePhotoStatus, "NONE");
});
