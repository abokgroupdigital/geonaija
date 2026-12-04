import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import manifest from "@/app/manifest";
import { BRAND, buildMetadata, jsonLdString, LEGACY_DEFAULT_DESCRIPTION, websiteJsonLd } from "@/lib/seo";

const pub = (p: string) => join(process.cwd(), "public", p);
function pngSize(p: string) { const b = readFileSync(pub(p)); assert.equal(b.subarray(1, 4).toString(), "PNG", p); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20), colorType: b[25] }; }
function jpgSize(p: string) { const b = readFileSync(pub(p)); let i = 2; while (i < b.length) { if (b[i] !== 0xff) { i++; continue; } const m = b[i + 1]; if (m >= 0xc0 && m <= 0xc3) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) }; i += 2 + b.readUInt16BE(i + 2); } throw new Error("no SOF"); }

test("brand assets exist at the exact sizes they are declared with", () => {
  for (const [f, n] of [["favicon-16x16.png", 16], ["favicon-32x32.png", 32], ["favicon-48x48.png", 48], ["apple-touch-icon.png", 180], ["icon-192.png", 192], ["icon-512.png", 512], ["icon-maskable-512.png", 512], ["brand/geonaija-symbol-128.png", 128]] as const) {
    const s = pngSize(f); assert.deepEqual([s.w, s.h], [n, n], f);
  }
  assert.deepEqual(pngSize("brand/geonaija-logo.png"), { w: 1254, h: 1254, colorType: 6 }, "official logo kept at full resolution, with transparency");
  assert.deepEqual(jpgSize("brand/og-image.jpg"), { w: 1200, h: 630 });
  assert.ok(readFileSync(pub("brand/og-image.jpg")).length < 300 * 1024, "preview image small enough for WhatsApp");
});
test("iOS/Android tiles are opaque (iOS paints transparency black); tab icons keep transparency", () => {
  for (const f of ["apple-touch-icon.png", "icon-192.png", "icon-512.png", "icon-maskable-512.png"]) assert.equal(pngSize(f).colorType, 2, `${f} is RGB, no alpha`);
  for (const f of ["favicon-16x16.png", "favicon-32x32.png", "favicon-48x48.png"]) assert.equal(pngSize(f).colorType, 6, `${f} is RGBA`);
});
test("favicon.ico contains 16, 32 and 48 px images", () => {
  const b = readFileSync(pub("favicon.ico")); assert.equal(b.readUInt16LE(2), 1); const n = b.readUInt16LE(4);
  const sizes = Array.from({ length: n }, (_, i) => b[6 + i * 16] || 256).sort((a, c) => a - c); assert.deepEqual(sizes, [16, 32, 48]);
});
test("manifest: GeoNaija name, green theme, warm ivory background, standalone, every icon file exists with its declared size", () => {
  const m = manifest();
  assert.equal(m.name, "GeoNaija"); assert.equal(m.short_name, "GeoNaija"); assert.equal(m.display, "standalone");
  assert.equal(m.theme_color, "#0A5C36"); assert.equal(m.background_color, "#F7F3EA");
  const icons = m.icons ?? [];
  assert.ok(icons.some((i) => i.sizes === "192x192") && icons.some((i) => i.sizes === "512x512" && i.purpose === "any") && icons.some((i) => i.purpose === "maskable"));
  for (const i of icons) { assert.ok(existsSync(pub(i.src.slice(1))), i.src); const s = pngSize(i.src.slice(1)); assert.equal(`${s.w}x${s.h}`, i.sizes, i.src); }
});
test("metadata: required title/description/OG/Twitter, absolute https image, canonical, icons", () => {
  const md = buildMetadata(null);
  assert.equal(String(md.metadataBase), "https://geonaija.com/");
  const t = md.title as { default: string; template: string };
  assert.equal(t.default, "GeoNaija | Explore. Discover. Know Nigeria."); assert.equal(t.template, "%s | GeoNaija");
  assert.equal(md.description, "Discover Nigeria through interactive maps, state information, history, culture, tourism, natural resources and educational resources.");
  const og = md.openGraph as Record<string, unknown> & { images: { url: string; width: number; height: number; alt: string }[] };
  assert.equal(og.type, "website"); assert.equal(og.siteName, "GeoNaija"); assert.equal(og.title, t.default); assert.equal(og.description, md.description);
  assert.equal(new URL(og.images[0].url, md.metadataBase as URL).href, "https://geonaija.com/brand/og-image.jpg");
  assert.deepEqual([og.images[0].width, og.images[0].height], [1200, 630]); assert.ok(og.images[0].alt.length > 20);
  const tw = md.twitter as { card: string; images: { url: string }[] };
  assert.equal(tw.card, "summary_large_image"); assert.equal(tw.images[0].url, BRAND.ogImage.path);
  assert.ok(md.alternates?.canonical); assert.ok((md.icons as { apple: unknown[] }).apple.length === 1);
});
test("Admin → Branding can rename the site or rewrite the description, but the untouched legacy default does not hide the new copy", () => {
  assert.equal(buildMetadata({ siteName: "GeoNaija", siteDescription: LEGACY_DEFAULT_DESCRIPTION }).description, BRAND.description);
  assert.equal(buildMetadata({ siteName: "GeoNaija", siteDescription: "My own words" }).description, "My own words");
  assert.equal((buildMetadata({ siteName: "Naija Atlas", siteDescription: null }).openGraph as { siteName: string }).siteName, "Naija Atlas");
});
test("structured data: absolute URLs, and the JSON cannot break out of its <script> tag", () => {
  const g = websiteJsonLd("https://geonaija.com")["@graph"] as { url: string; logo: { url: string } }[];
  assert.equal(g[0].logo.url, "https://geonaija.com/icon-512.png"); assert.equal(g[1].url, "https://geonaija.com/");
  assert.ok(!jsonLdString({ x: "</script><script>alert(1)</script>" }).includes("</script>"));
});
