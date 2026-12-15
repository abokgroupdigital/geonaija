import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSearchUrl, creditFor, imageUrlAllowed, licenseAllowed, parseCommonsResponse, pickBest, queriesFor, tokens, type Candidate } from "@/lib/images/commons";

// Shape follows the MediaWiki API (formatversion=2 array form and formatversion=1 object form).
const page = (title: string, over: Record<string, unknown> = {}, meta: Record<string, string> = {}) => ({
  title: `File:${title}`, index: 1,
  imageinfo: [{ thumburl: `https://upload.wikimedia.org/thumb/${title}/800px-${title}`, url: `https://upload.wikimedia.org/${title}`, descriptionurl: `https://commons.wikimedia.org/wiki/File:${title}`, width: 3000, height: 2000, mime: "image/jpeg",
    extmetadata: { LicenseShortName: { value: meta.license ?? "CC BY-SA 4.0" }, Artist: { value: meta.artist ?? '<a href="//commons.wikimedia.org/wiki/User:Ade">Ade &amp; Co</a>' }, ImageDescription: { value: meta.desc ?? "Zuma Rock near Abuja, Nigeria" } }, ...over }],
});

test("buildSearchUrl asks for url, mime, size and licence metadata", () => {
  const u = new URL(buildSearchUrl("Zuma Rock Nigeria"));
  assert.equal(u.hostname, "commons.wikimedia.org");
  assert.equal(u.searchParams.get("gsrnamespace"), "6");
  assert.match(u.searchParams.get("iiprop")!, /extmetadata/);
  assert.match(u.searchParams.get("gsrsearch")!, /Zuma Rock Nigeria/);
});

test("parseCommonsResponse reads both response shapes and strips HTML from credits", () => {
  const v2 = { query: { pages: [page("Zuma_Rock.jpg")] } };
  const v1 = { query: { pages: { "123": page("Zuma_Rock.jpg") } } };
  for (const j of [v2, v1]) {
    const [c] = parseCommonsResponse(j);
    assert.equal(c.title, "Zuma_Rock.jpg"); assert.equal(c.license, "CC BY-SA 4.0"); assert.equal(c.artist, "Ade & Co");
    assert.match(c.thumbUrl, /^https:\/\/upload\.wikimedia\.org/); assert.match(c.pageUrl, /commons\.wikimedia\.org\/wiki\/File:/);
  }
  assert.deepEqual(parseCommonsResponse({}), []); assert.deepEqual(parseCommonsResponse(null), []);
  assert.deepEqual(parseCommonsResponse({ query: { pages: [{ title: "File:x.jpg" }] } }), []); // no imageinfo
});

test("only freely-licensed images are accepted", () => {
  for (const ok of ["CC BY-SA 4.0", "CC BY 3.0", "CC0", "Public domain", "PD-self", "CC BY-SA 2.5"]) assert.equal(licenseAllowed(ok), true, ok);
  for (const no of ["CC BY-NC 4.0", "CC BY-ND 2.0", "Fair use", "All rights reserved", "", "Copyrighted free use provided that", "CC BY-NC-SA 3.0"]) assert.equal(licenseAllowed(no), false, no);
});

const cand = (title: string, o: Partial<Candidate> = {}): Candidate => ({ title, thumbUrl: "https://u/t.jpg", fileUrl: "https://u/f.jpg", pageUrl: "https://c/w", width: 2000, height: 1200, mime: "image/jpeg", license: "CC BY-SA 4.0", artist: "A", description: "", index: 1, ...o });

test("pickBest chooses the matching, licensed, large photo — and refuses weak matches", () => {
  const good = cand("Zuma Rock Abuja.jpg", { description: "Zuma Rock" });
  const picked = pickBest([cand("Random river.jpg"), good, cand("Zuma Rock map.jpg"), cand("Zuma Rock small.jpg", { width: 400 }), cand("Zuma Rock nc.jpg", { license: "CC BY-NC 4.0" }), cand("Zuma Rock.svg", { mime: "image/svg+xml" })], "Zuma Rock");
  assert.equal(picked?.candidate.title, "Zuma Rock Abuja.jpg");
  assert.equal(pickBest([cand("Random river.jpg")], "Zuma Rock"), null);
  assert.equal(pickBest([cand("Olumo flag.jpg")], "Olumo"), null); // flags/maps/logos excluded
  assert.equal(pickBest([], "Zuma Rock"), null);
  assert.equal(pickBest([good], "The State"), null); // nothing distinctive to match on
  assert.equal(pickBest([cand("Lagos skyline.jpg")], "Lagos", { require: ["Lagos"] })?.candidate.title, "Lagos skyline.jpg");
  assert.equal(pickBest([cand("Lagos skyline.jpg")], "Skyline", { require: ["Kano"] }), null);
});

test("credit, queries, tokens and URL allow-list", () => {
  assert.equal(creditFor(cand("x", { artist: "Ade" })), "Ade / Wikimedia Commons");
  assert.equal(creditFor(cand("x", { artist: "" })), "Wikimedia Commons contributor / Wikimedia Commons");
  assert.deepEqual(queriesFor("ATTRACTION", "Zuma Rock", "Niger", "Minna"), ["Zuma Rock Niger Nigeria", "Zuma Rock Nigeria"]);
  assert.deepEqual(queriesFor("BANNER", "", "Kano", "Kano"), ["Kano State Nigeria", "Kano Nigeria"]);
  assert.deepEqual(tokens("The University of Lagos"), ["university", "lagos"]);
  assert.equal(imageUrlAllowed("https://upload.wikimedia.org/a.jpg"), true);
  assert.equal(imageUrlAllowed("/images/states/kano.jpg"), true);
  for (const bad of ["javascript:alert(1)", "http://insecure.example/a.jpg", "/images/../secret.jpg", "/other/a.jpg", "data:image/png;base64,AAAA", "ftp://x/a.jpg", "not a url"]) assert.equal(imageUrlAllowed(bad), false, bad);
});

import { cleanImageUrl, isOptimisedHost } from "@/lib/images/hosts";
test("Commons thumbnail hosts are supported and tracking parameters are removed", () => {
  const real = "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Kano_municipal_council_gate.jpg/960px-Kano_municipal_council_gate.jpg?utm_source=commons.wikimedia.org&utm_campaign=imageinfo&utm_content=thumbnail";
  // Remote photos never use the optimiser (so no host configuration can break them); only /images/... does.
  assert.equal(isOptimisedHost(real), false);
  assert.equal(isOptimisedHost("https://upload.wikimedia.org/a.jpg"), false);
  assert.equal(isOptimisedHost("https://example.com/a.jpg"), false);
  assert.equal(isOptimisedHost("//evil.example/a.jpg"), false);
  assert.equal(isOptimisedHost("/images/states/kano.jpg"), true);
  assert.equal(cleanImageUrl(real), "https://thumb.wikimedia.org/wikipedia/commons/thumb/d/d5/Kano_municipal_council_gate.jpg/960px-Kano_municipal_council_gate.jpg");
  assert.equal(cleanImageUrl("https://x.org/a.jpg?keep=1&utm_source=z"), "https://x.org/a.jpg?keep=1");
  const [c] = parseCommonsResponse({ query: { pages: [page("Kano_gate.jpg", { thumburl: real })] } });
  assert.ok(!c.thumbUrl.includes("utm_"));
});

import { governorPhotoVisible } from "@/lib/images/governor";
import { personSearchName } from "@/lib/images/commons";

test("governor photo is visible only when approved AND for the current governor", () => {
  const base = { governorName: "Abba Kabir Yusuf", governorPhotoUrl: "https://x/a.jpg", governorPhotoStatus: "APPROVED", governorPhotoFor: "Abba Kabir Yusuf" };
  assert.equal(governorPhotoVisible(base), true);
  assert.equal(governorPhotoVisible({ ...base, governorPhotoFor: "abba kabir yusuf " }), true); // case/space tolerant
  assert.equal(governorPhotoVisible({ ...base, governorName: "Someone New" }), false); // governor changed → old face hidden
  assert.equal(governorPhotoVisible({ ...base, governorPhotoStatus: "PENDING" }), false);
  assert.equal(governorPhotoVisible({ ...base, governorPhotoStatus: "REJECTED" }), false);
  assert.equal(governorPhotoVisible({ ...base, governorPhotoUrl: null }), false);
  assert.equal(governorPhotoVisible({ ...base, governorPhotoFor: null }), false);
  assert.equal(governorPhotoVisible({ ...base, governorName: null }), false);
});

test("person search names drop titles and brackets; queries are most specific first", () => {
  assert.equal(personSearchName("Dr. Ahmadu Umaru Fintiri"), "Ahmadu Umaru Fintiri");
  assert.equal(personSearchName("Nyesom Wike (Minister)"), "Nyesom Wike");
  assert.equal(personSearchName("Alhaji Uba Sani"), "Uba Sani");
  assert.deepEqual(queriesFor("GOVERNOR", "Abba Kabir Yusuf", "Kano"), ["Abba Kabir Yusuf governor Kano", "Abba Kabir Yusuf Nigeria", "Abba Kabir Yusuf"]);
});

test("governor matching: full name + context required, namesakes and first-name-only rejected, portraits allowed", () => {
  const opts = { allowPortrait: true, minWidth: 300, minMatch: 0.6, minTokens: 2, requireAny: ["governor", "nigeria", "nigerian", "gov"] };
  const right = cand("Abba Kabir Yusuf, Governor of Kano State portrait.jpg", { width: 600, height: 800, description: "Governor of Kano State, Nigeria" });
  assert.equal(pickBest([right], "Abba Kabir Yusuf", opts)?.candidate.title, right.title); // portrait word is fine for people
  assert.equal(pickBest([cand("Abba Yusuf footballer.jpg", { description: "Football match in Spain", width: 800 })], "Abba Kabir Yusuf", opts), null); // namesake, no Nigeria/governor context
  assert.equal(pickBest([cand("Abba in Lagos.jpg", { description: "Nigeria", width: 800 })], "Abba Kabir Yusuf", opts), null); // first name only (1 of 3 tokens)
  assert.equal(pickBest([cand("Kabir Yusuf Nigeria.jpg", { width: 800 })], "Abba Kabir Yusuf", opts)?.candidate.title, "Kabir Yusuf Nigeria.jpg"); // 2 of 3 + context: proposed (human still approves)
  assert.equal(pickBest([cand("Yusuf Nigeria.jpg", { width: 800 })], "Abba Kabir Yusuf", opts), null); // only 1 token
  assert.equal(pickBest([cand("Abba Kabir Yusuf governor.jpg", { width: 200 })], "Abba Kabir Yusuf", opts), null); // too small
  assert.equal(pickBest([cand("Abba Kabir Yusuf governor.jpg", { width: 800, license: "CC BY-NC 4.0" })], "Abba Kabir Yusuf", opts), null); // non-free
  assert.equal(pickBest([cand("Abba Kabir Yusuf governor office building.jpg", { width: 800 })], "Abba Kabir Yusuf", opts), null); // a building, not a person
  // places still exclude portraits
  assert.equal(pickBest([cand("Zuma Rock portrait.jpg")], "Zuma Rock"), null);
});

test("FCT: the portrait search asks for the Minister (the FCT has no governor); every state's search is unchanged", () => {
  assert.deepEqual(queriesFor("GOVERNOR", "Nyesom Wike", "Federal Capital Territory"), ["Nyesom Wike Minister Federal Capital Territory", "Nyesom Wike Nigeria", "Nyesom Wike"]);
  assert.deepEqual(queriesFor("GOVERNOR", "Abba Kabir Yusuf", "Kano"), ["Abba Kabir Yusuf governor Kano", "Abba Kabir Yusuf Nigeria", "Abba Kabir Yusuf"]);
});
