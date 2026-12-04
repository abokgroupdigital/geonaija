import { test } from "node:test";
import assert from "node:assert/strict";
import { commonsImages, extractImageTopic, findImages, libraryImages, shouldShowImages, type Fetcher, type ImageDb } from "@/lib/si/images";

const ext = (u: string, mime = "image/jpeg") => ({ thumburl: u, url: u, descriptionurl: "https://commons.wikimedia.org/wiki/File:X", width: 1600, height: 1000, mime });
const page = (title: string, index: number, license: string, artist: string, desc: string, mime?: string) => ({
  title: `File:${title}`, index,
  imageinfo: [{ ...ext(`https://upload.wikimedia.org/wikipedia/commons/thumb/${index}/${encodeURIComponent(title)}/900px-${encodeURIComponent(title)}`, mime), extmetadata: { LicenseShortName: { value: license }, Artist: { value: `<a href="x">${artist}</a>` }, ImageDescription: { value: desc } } }],
});
const COMMONS = { query: { pages: [
  page("Mambilla Plateau tea farm.jpg", 1, "CC BY-SA 4.0", "Jane Doe", "Tea plantation on the Mambilla Plateau, Taraba State"),
  page("Mambilla Plateau view.jpg", 2, "CC BY 2.0", "John Roe", "View across the Mambilla Plateau"),
  page("Mambilla Plateau NC.jpg", 3, "CC BY-NC 4.0", "Nope", "Mambilla Plateau (non-commercial licence)"),
  page("Swiss Alps.jpg", 4, "CC BY 4.0", "Someone", "Mountains in Switzerland"),
  page("Mambilla flag.jpg", 5, "CC BY 4.0", "Someone", "Mambilla Plateau flag"),
] } };

function fetcher(opts: { head?: boolean; json?: unknown; fail?: boolean } = {}): { f: Fetcher; calls: string[] } {
  const calls: string[] = [];
  const f: Fetcher = async (url, init) => {
    calls.push(`${init?.method ?? "GET"} ${url.slice(0, 60)}`);
    if (opts.fail) throw new Error("network down");
    if (init?.method === "HEAD") return { ok: opts.head ?? true, status: 200, json: async () => ({}), headers: { get: () => "image/jpeg" } };
    return { ok: true, status: 200, json: async () => opts.json ?? COMMONS, headers: { get: () => "application/json" } };
  };
  return { f, calls };
}

test("topic extraction: places and concepts from the prompts in the brief", () => {
  assert.equal(extractImageTopic("Request information about the Mambilla Plateau"), "Mambilla Plateau");
  assert.equal(extractImageTopic("Explain the geographical features and tourist attractions of Taraba State."), "Taraba");
  assert.equal(extractImageTopic("Explain photosynthesis to a secondary school student."), "photosynthesis");
  assert.equal(extractImageTopic("Teach me how photosynthesis works"), "photosynthesis");
});
test("images are skipped where they add nothing (simple facts, arithmetic, data, presentation)", () => {
  assert.equal(shouldShowImages("What is the capital of Nigeria?", "ask"), false);
  assert.equal(shouldShowImages("Calculate 12*12", "learn"), false);
  assert.equal(shouldShowImages("compare two means", "data"), false);
  assert.equal(shouldShowImages("Tell me about the Mambilla Plateau", "explore"), true);
  assert.equal(shouldShowImages("What is the capital of Nigeria? show me a map", "ask"), true);
});
test("Commons: only free-licence, on-topic, accessible images — each with credit, licence and source page", async () => {
  const { f } = fetcher();
  const out = await commonsImages("Mambilla Plateau", f, { max: 3, now: 1 });
  assert.deepEqual(out.map((i) => i.caption).sort(), ["Tea plantation on the Mambilla Plateau, Taraba State", "View across the Mambilla Plateau"]);
  for (const i of out) { assert.match(i.credit, /Wikimedia Commons/); assert.match(i.license, /^CC BY/); assert.match(i.sourceUrl, /^https:\/\/commons\.wikimedia\.org\//); assert.match(i.url, /^https:\/\/upload\.wikimedia\.org\//); assert.ok(i.alt); }
  assert.ok(!out.some((i) => /NC|Swiss|flag/i.test(i.caption)), "NC licence, off-topic and flag images are excluded");
});
test("Commons: unreachable images are dropped; a network failure yields no images, never a made-up one", async () => {
  assert.deepEqual(await commonsImages("Mambilla Plateau X1", fetcher({ head: false }).f, { now: 2 }), []);
  assert.deepEqual(await commonsImages("Mambilla Plateau X2", fetcher({ fail: true }).f, { now: 3 }), []);
  assert.deepEqual(await commonsImages("Zzzz Qqqq", fetcher().f, { now: 4 }), []); // nothing relevant → nothing shown
});
test("Commons results are cached (second request makes no network call)", async () => {
  const a = fetcher(); await commonsImages("Mambilla Plateau", a.f, { now: 10 });
  const b = fetcher(); const again = await commonsImages("Mambilla Plateau", b.f, { now: 20 });
  assert.equal(b.calls.length, 0); assert.ok(again.length > 0);
});
test("library: approved photos with credit are used; entries lacking attribution or with unsafe URLs are not", async () => {
  const st = (name: string, imageUrl: string | null, imageCredit: string | null) => ({ name, imageUrl, imageCredit, imageLicense: "CC BY 4.0", imageSourceUrl: "https://commons.wikimedia.org/wiki/File:T.jpg" });
  const db: ImageDb = {
    states: async () => [st("Taraba", "/images/states/taraba.jpg", "A. Photographer"), st("Kano", "https://x.test/k.jpg", null)],
    places: async () => [{ ...st("Gashaka Gumti National Park", "https://upload.wikimedia.org/g.jpg", "B. Photographer"), state: { name: "Taraba" } }, { ...st("Bad Place", "javascript:alert(1)", "C"), state: { name: "Taraba" } }],
  };
  const out = await libraryImages("tourist attractions of Taraba State and Kano State", db, 5);
  assert.deepEqual(out.map((i) => i.caption), ["Taraba State", "Gashaka Gumti National Park, Taraba State"]);
  assert.ok(out.every((i) => i.credit && i.origin === "geonaija"));
});
test("findImages: library first, Commons tops up, and any failure is swallowed", async () => {
  const empty: ImageDb = { states: async () => [], places: async () => [] };
  assert.ok((await findImages("Request information about the Mambilla Plateau", "explore", { db: empty, fetch: fetcher().f })).length > 0);
  const boom: ImageDb = { states: async () => { throw new Error("db"); }, places: async () => [] };
  assert.deepEqual(await findImages("Tell me about Zzzz Qqqq", "explore", { db: boom, fetch: fetcher({ fail: true }).f }), []);
});
