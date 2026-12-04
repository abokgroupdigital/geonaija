import { test } from "node:test";
import assert from "node:assert/strict";
import { BrandingSchema, MediaSchema, NewsSchema, PlaceSchema, StateContentSchema, packSocialLinks, parseSocialLinks, photoMetaError, slugify, uniqueSlug } from "../lib/content";

test("slugify: accents, symbols, length, never empty", () => {
  assert.equal(slugify("Lagos Tech Hub opens!"), "lagos-tech-hub-opens");
  assert.equal(slugify("Ọ̀yọ́ & Ògún — Budget"), "oyo-and-ogun-budget");
  assert.equal(slugify("!!!"), "article");
  assert.ok(slugify("a".repeat(300)).length <= 80);
  assert.ok(!slugify("Hello world -- ").endsWith("-"));
});

test("uniqueSlug adds -2, -3 until free", () => {
  const taken = new Set(["a", "a-2"]);
  assert.equal(uniqueSlug("a", (s) => taken.has(s)), "a-3");
  assert.equal(uniqueSlug("b", (s) => taken.has(s)), "b");
});

const news = { title: "Kano opens new road", content: "The state government opened a new road on Monday.", category: "Infrastructure" };

test("news: valid input, checkboxes, blanks become undefined", () => {
  const r = NewsSchema.parse({ ...news, summary: "", imageUrl: "", isBreaking: "on", publish: "on" });
  assert.equal(r.summary, undefined); assert.equal(r.imageUrl, undefined); assert.equal(r.isBreaking, true); assert.equal(r.isPinned, false); assert.equal(r.publish, true);
});

test("news: rejects short title, unknown category, unsafe image / source URLs", () => {
  assert.throws(() => NewsSchema.parse({ ...news, title: "Hi" }));
  assert.throws(() => NewsSchema.parse({ ...news, category: "Gossip" }));
  assert.throws(() => NewsSchema.parse({ ...news, imageUrl: "javascript:alert(1)" }));
  assert.throws(() => NewsSchema.parse({ ...news, imageUrl: "http://insecure.example/x.jpg" }));
  assert.throws(() => NewsSchema.parse({ ...news, sourceUrl: "http://example.com" }));
  assert.doesNotThrow(() => NewsSchema.parse({ ...news, imageUrl: "/images/news/a.jpg", sourceUrl: "https://example.com/story" }));
});

test("media: needs an allowed image URL and a known category", () => {
  assert.doesNotThrow(() => MediaSchema.parse({ filename: "kano.jpg", url: "https://upload.example/kano.jpg", category: "State Images", fileSize: "1200" }));
  assert.throws(() => MediaSchema.parse({ filename: "x", url: "data:image/png;base64,AAAA", category: "Other" }));
  assert.throws(() => MediaSchema.parse({ filename: "x", url: "https://a.b/c.jpg", category: "Nope" }));
});

test("branding: hex colours, social links packed/parsed safely", () => {
  const base = { siteName: "GeoNaija", siteDescription: "Nigeria atlas", primaryColor: "#0A5C36", secondaryColor: "#D4A017" };
  assert.doesNotThrow(() => BrandingSchema.parse(base));
  assert.throws(() => BrandingSchema.parse({ ...base, primaryColor: "green" }));
  assert.throws(() => BrandingSchema.parse({ ...base, x: "http://x.com/geonaija" }));
  const packed = packSocialLinks({ x: "https://x.com/geonaija", facebook: undefined });
  assert.deepEqual(parseSocialLinks(packed), { x: "https://x.com/geonaija" });
  assert.equal(packSocialLinks({}), null);
  assert.deepEqual(parseSocialLinks("not json"), {});
  assert.deepEqual(parseSocialLinks(JSON.stringify({ x: "javascript:alert(1)", youtube: "https://youtube.com/@g" })), { youtube: "https://youtube.com/@g" });
});

test("state content: governor date + photo URL validation", () => {
  const r = StateContentSchema.parse({ stateId: "KN", governorName: "A B", governorAssumedOffice: "2023-05-29", governorPhotoUrl: "/images/governors/kn.jpg", imageUrl: "" });
  assert.equal(r.governorAssumedOffice?.getUTCFullYear(), 2023); assert.equal(r.imageUrl, undefined);
  assert.throws(() => StateContentSchema.parse({ stateId: "KN", governorAssumedOffice: "1850-01-01" }));
  assert.throws(() => StateContentSchema.parse({ stateId: "KN", governorPhotoUrl: "/images/../etc/passwd.jpg" }));
});

test("place: GPS format, year range, enums", () => {
  assert.doesNotThrow(() => PlaceSchema.parse({ id: "p", gpsCoords: "6.4541, 3.3947", established: "1962", ownership: "Federal", institutionType: "University" }));
  assert.throws(() => PlaceSchema.parse({ id: "p", gpsCoords: "somewhere" }));
  assert.throws(() => PlaceSchema.parse({ id: "p", established: "1500" }));
  assert.throws(() => PlaceSchema.parse({ id: "p", ownership: "Pirate" }));
  assert.equal(PlaceSchema.parse({ id: "p" }).isPublished, false); // unchecked box = hidden, so the form's checkbox decides
});

test("photo needs credit and licence", () => {
  assert.equal(photoMetaError(undefined, undefined, undefined), null);
  assert.ok(photoMetaError("/images/a.jpg", "Me", undefined));
  assert.equal(photoMetaError("/images/a.jpg", "Me", "Own work"), null);
});
