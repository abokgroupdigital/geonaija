import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULTS, HOMEPAGE_CATEGORIES, HomepageAssetSchema, assetPhotoError, buildCards, type AssetRow } from "../lib/si/homepage-assets";
import { removeImage, saveAsset, type Deps, type StoredRow } from "../lib/si/homepage-admin";

const JPG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, ...new Array(64).fill(1)]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...new Array(64).fill(1)]);
const cfg = { url: "https://x.supabase.co", key: "k", bucket: "b" };
const prefix = `${cfg.url}/storage/v1/object/public/${cfg.bucket}/`;
const good = { title: "Interactive Atlas", description: "Explore Nigeria.", altText: "Map of Nigeria with state boundaries", imageCredit: "Ada Obi", imageLicense: "Own work", sourceUrl: "", isActive: "true" };

/** An in-memory stand-in for the database and storage that records the order of every operation. */
function harness(over: Partial<Deps> = {}, start: StoredRow | null = null) {
  const log: string[] = []; const files = new Set<string>(); let row = start; let n = 0;
  if (start?.imageUrl) files.add(start.imageUrl);
  const d: Deps = {
    storage: cfg,
    upload: async (_c, path) => { log.push("upload"); const url = `${prefix}${path}?n=${++n}`; files.add(url); return url; },
    remove: async (_c, url) => { log.push(`remove:${files.has(url) ? "old" : "?"}`); files.delete(url); },
    find: async () => row,
    save: async (_cat, data) => { log.push("save"); row = { id: "1", imageUrl: (data.imageUrl as string | null) ?? null, storagePath: (data.storagePath as string | null) ?? null }; },
    ...over,
  };
  return { d, log, files, get row() { return row; } };
}

test("four categories, each with default text and no hard-coded image", () => {
  assert.deepEqual([...HOMEPAGE_CATEGORIES], ["ATLAS", "RESOURCES", "UNIVERSITIES", "TOURISM"]);
  const cards = buildCards([]);
  assert.deepEqual(cards.map((c) => c.title), ["Interactive Atlas", "Resources Map", "Universities", "Tourist Attractions"]);
  assert.ok(cards.every((c) => c.image === null), "no image appears unless an administrator uploaded one");
  assert.equal(DEFAULTS.ATLAS.href, "/#atlas"); assert.equal(DEFAULTS.RESOURCES.href, "/resources");
});

test("a saved, active image is what the homepage shows; inactive hides the picture but keeps the card", () => {
  const row: AssetRow = { category: "ATLAS", title: "Atlas!", description: "d", imageUrl: "https://x/a.jpg", altText: "alt", imageCredit: "c", imageLicense: "l", sourceUrl: null, isActive: true, displayOrder: 0 };
  assert.equal(buildCards([row]).find((c) => c.category === "ATLAS")?.image?.url, "https://x/a.jpg");
  assert.equal(buildCards([row]).find((c) => c.category === "ATLAS")?.title, "Atlas!");
  const off = buildCards([{ ...row, isActive: false }]).find((c) => c.category === "ATLAS")!;
  assert.equal(off.image, null); assert.equal(off.title, "Atlas!");
});

test("an approved library photo fills in only when no homepage picture is active", () => {
  const fb = { url: "https://x/lib.jpg", alt: "Campus", credit: "c", license: "l", sourceUrl: null };
  const c = buildCards([], { UNIVERSITIES: fb }).find((x) => x.category === "UNIVERSITIES")!;
  assert.equal(c.image?.url, "https://x/lib.jpg"); assert.equal(c.fromLibrary, true);
  const row: AssetRow = { category: "UNIVERSITIES", title: "U", description: "d", imageUrl: "https://x/own.jpg", altText: "a", imageCredit: "c", imageLicense: "l", sourceUrl: null, isActive: true, displayOrder: 0 };
  assert.equal(buildCards([row], { UNIVERSITIES: fb }).find((x) => x.category === "UNIVERSITIES")?.image?.url, "https://x/own.jpg");
});

test("validation: alt text, credit and licence are required with a picture; sources must be https", () => {
  assert.equal(HomepageAssetSchema.safeParse({ ...good, title: "" }).success, false);
  assert.equal(HomepageAssetSchema.safeParse({ ...good, sourceUrl: "http://insecure.example" }).success, false);
  assert.equal(HomepageAssetSchema.safeParse({ ...good, sourceUrl: "https://commons.wikimedia.org/x" }).success, true);
  assert.match(assetPhotoError(true, { altText: undefined, imageCredit: "c", imageLicense: "l" }) ?? "", /alternative text/);
  assert.match(assetPhotoError(true, { altText: "a", imageCredit: undefined, imageLicense: "l" }) ?? "", /credit and a licence/);
  assert.equal(assetPhotoError(false, { altText: undefined, imageCredit: undefined, imageLicense: undefined }), null);
});

test("upload: type is judged by file CONTENT, size limit enforced, nothing changes on rejection", async () => {
  const h = harness();
  const exe = await saveAsset({ category: "ATLAS", fields: good, file: { name: "evil.jpg", bytes: new Uint8Array([0x4d, 0x5a, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) }, actorId: "a" }, h.d);
  assert.equal(exe.ok, false); assert.deepEqual(h.log, []);
  const big = await saveAsset({ category: "ATLAS", fields: good, file: { name: "big.jpg", bytes: new Uint8Array(4 * 1024 * 1024 + 1).fill(0xff) }, actorId: "a" }, h.d);
  assert.equal(big.ok, false); assert.deepEqual(h.log, []);
  const gif = await saveAsset({ category: "ATLAS", fields: good, file: { name: "a.gif", bytes: JPG }, actorId: "a" }, h.d);
  assert.equal(gif.ok, false);
  const noAlt = await saveAsset({ category: "ATLAS", fields: { ...good, altText: "" }, file: { name: "a.jpg", bytes: JPG }, actorId: "a" }, h.d);
  assert.equal(noAlt.ok, false); assert.deepEqual(h.log, []);
});

test("upload without configured storage fails clearly (503) and changes nothing", async () => {
  const h = harness({ storage: null });
  const r = await saveAsset({ category: "ATLAS", fields: good, file: { name: "a.jpg", bytes: JPG }, actorId: "a" }, h.d);
  assert.equal(r.ok, false); assert.equal(!r.ok && r.status, 503); assert.deepEqual(h.log, []);
});

test("first upload: upload → save, row holds the URL and storage path", async () => {
  const h = harness();
  const r = await saveAsset({ category: "ATLAS", fields: good, file: { name: "Atlas Map.PNG", bytes: PNG }, actorId: "admin1" }, h.d);
  assert.equal(r.ok, true); assert.deepEqual(h.log, ["upload", "save"]);
  assert.match(h.row!.storagePath!, /^homepage\/\d{4}-\d{2}\/[0-9a-f]{8}-atlas-atlas-map\.png$/);
  assert.ok(h.row!.imageUrl!.startsWith(prefix));
});

test("replace: the OLD file is deleted only AFTER the new upload and the database update both succeed", async () => {
  const old = `${prefix}homepage/2026-11/old.jpg`;
  const h = harness({}, { id: "1", imageUrl: old, storagePath: "homepage/2026-11/old.jpg" });
  const r = await saveAsset({ category: "ATLAS", fields: good, file: { name: "new.jpg", bytes: JPG }, actorId: "a" }, h.d);
  assert.equal(r.ok, true); assert.deepEqual(h.log, ["upload", "save", "remove:old"]);
  assert.ok(!h.files.has(old)); assert.ok(h.row!.imageUrl !== old);
});

test("replace: if the database update fails, the new file is cleaned up and the OLD image is kept", async () => {
  const old = `${prefix}homepage/2026-11/old.jpg`;
  const h = harness({ save: async () => { throw new Error("db down"); } }, { id: "1", imageUrl: old, storagePath: "p" });
  const r = await saveAsset({ category: "ATLAS", fields: good, file: { name: "new.jpg", bytes: JPG }, actorId: "a" }, h.d);
  assert.equal(r.ok, false); assert.ok(h.files.has(old), "old image must survive");
  assert.equal([...h.files].length, 1, "the orphaned new upload is removed");
});

test("replace: if the upload fails, nothing is saved and the OLD image is kept", async () => {
  const old = `${prefix}homepage/2026-11/old.jpg`;
  const h = harness({ upload: async () => { throw new Error("storage down"); } }, { id: "1", imageUrl: old, storagePath: "p" });
  const r = await saveAsset({ category: "ATLAS", fields: good, file: { name: "new.jpg", bytes: JPG }, actorId: "a" }, h.d);
  assert.equal(r.ok, false); assert.deepEqual(h.log, []); assert.ok(h.files.has(old)); assert.equal(h.row!.imageUrl, old);
});

test("text-only save keeps the image and its file untouched", async () => {
  const old = `${prefix}homepage/2026-11/old.jpg`;
  const h = harness({}, { id: "1", imageUrl: old, storagePath: "p" });
  const r = await saveAsset({ category: "ATLAS", fields: { ...good, title: "New title" }, file: null, actorId: "a" }, h.d);
  assert.equal(r.ok, true); assert.deepEqual(h.log, ["save"]); assert.equal(h.row!.imageUrl, old);
});

test("remove: database first, then the file; no image means nothing to do", async () => {
  const old = `${prefix}homepage/2026-11/old.jpg`;
  const h = harness({}, { id: "1", imageUrl: old, storagePath: "p" });
  assert.equal((await removeImage({ category: "ATLAS", actorId: "a" }, h.d)).ok, true);
  assert.deepEqual(h.log, ["save", "remove:old"]); assert.equal(h.row!.imageUrl, null);
  const none = harness();
  assert.equal((await removeImage({ category: "ATLAS", actorId: "a" }, none.d)).ok, true); assert.deepEqual(none.log, []);
});

test("admin API: refuses anonymous callers (401) on every method, before touching anything", async () => {
  const { POST, DELETE, GET } = await import("../app/api/admin/si-homepage/route");
  const fd = new FormData(); fd.set("category", "ATLAS"); fd.set("title", "x"); fd.set("description", "y");
  const post = await POST(new Request("http://localhost/api/admin/si-homepage", { method: "POST", body: fd }));
  assert.equal(post?.status, 401);
  assert.equal((await DELETE(new Request("http://localhost/api/admin/si-homepage?category=ATLAS", { method: "DELETE" })))?.status, 401);
  assert.equal((await GET())?.status, 401);
});
