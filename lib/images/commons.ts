/**
 * Wikimedia Commons photo lookup — pure logic (no network), so it is unit-tested.
 * The fetch script supplies the HTTP part. Only freely-licensed photos are ever proposed,
 * every proposal carries its credit + licence + source page, and nothing is shown until approved.
 */
export interface Candidate {
  title: string;
  thumbUrl: string;
  fileUrl: string;
  pageUrl: string;
  width: number;
  height: number;
  mime: string;
  license: string;
  licenseUrl?: string;
  artist: string;
  description: string;
  index: number;
}

import { cleanImageUrl } from "./hosts";

export const COMMONS_API = "https://commons.wikimedia.org/w/api.php";
export const USER_AGENT = "GeoNaijaImageBot/1.0 (https://geonaija.com; educational atlas of Nigeria; contact: site owner)";

export function buildSearchUrl(query: string, limit = 8, thumbWidth = 800): string {
  const p = new URLSearchParams({
    action: "query", format: "json", formatversion: "2", generator: "search", gsrnamespace: "6", gsrlimit: String(limit),
    gsrsearch: `${query} filetype:bitmap`, prop: "imageinfo", iiprop: "url|mime|size|extmetadata", iiurlwidth: String(thumbWidth),
    iiextmetadatafilter: "LicenseShortName|LicenseUrl|Artist|Credit|ImageDescription|ObjectName",
  });
  return `${COMMONS_API}?${p.toString()}`;
}

const strip = (html: string) =>
  html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/\s+/g, " ").trim();

/** Free licences we accept. Non-commercial / no-derivatives / fair-use / unknown are rejected. */
export function licenseAllowed(license: string): boolean {
  const l = license.trim();
  if (!l) return false;
  if (/\b(NC|ND)\b|non-?commercial|no derivatives|fair use|copyrighted|all rights reserved|GFDL\s*$/i.test(l)) return false;
  return /^(CC0|CC[ -]BY(-SA)?[ -]\d|Public domain|PD[ -]|Attribution)/i.test(l);
}

type MetaVal = { value?: string } | undefined;
interface RawPage {
  title?: string; index?: number;
  imageinfo?: { thumburl?: string; url?: string; descriptionurl?: string; width?: number; height?: number; mime?: string; extmetadata?: Record<string, MetaVal> }[];
}

/** Accepts both formatversion=2 (array) and formatversion=1 (object keyed by page id). */
export function parseCommonsResponse(json: unknown): Candidate[] {
  const q = (json as { query?: { pages?: unknown } } | null)?.query;
  const pagesRaw = q?.pages;
  const pages: RawPage[] = Array.isArray(pagesRaw) ? (pagesRaw as RawPage[]) : pagesRaw && typeof pagesRaw === "object" ? Object.values(pagesRaw as Record<string, RawPage>) : [];
  const out: Candidate[] = [];
  for (const p of pages) {
    const ii = p.imageinfo?.[0];
    if (!ii || !p.title || !(ii.thumburl || ii.url)) continue;
    const m = ii.extmetadata ?? {};
    out.push({
      title: p.title.replace(/^File:/i, ""),
      thumbUrl: cleanImageUrl(ii.thumburl ?? ii.url!),
      fileUrl: cleanImageUrl(ii.url ?? ii.thumburl!),
      pageUrl: ii.descriptionurl ?? `https://commons.wikimedia.org/wiki/${encodeURIComponent(p.title)}`,
      width: ii.width ?? 0, height: ii.height ?? 0, mime: ii.mime ?? "",
      license: strip(m.LicenseShortName?.value ?? ""),
      licenseUrl: m.LicenseUrl?.value,
      artist: strip(m.Artist?.value ?? m.Credit?.value ?? ""),
      description: strip(m.ImageDescription?.value ?? m.ObjectName?.value ?? ""),
      index: p.index ?? 999,
    });
  }
  return out.sort((a, b) => a.index - b.index);
}

const STOP = new Set(["the", "of", "and", "in", "at", "a", "an", "for", "state", "nigeria", "federal", "national"]);
export const tokens = (s: string) => s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
const BAD_TITLE_PERSON = /\b(map|flag|logo|seal|coat of arms|emblem|diagram|locator|chart|poster|signature|stamp|banknote|building|house|office|residence|stadium|cartoon|caricature)\b/i;
const BAD_TITLE = /\b(map|flag|logo|seal|coat of arms|emblem|diagram|locator|location|chart|poster|signature|portrait|stamp|banknote)\b/i;

export interface PickOptions {
  minMatch?: number;
  minWidth?: number;
  require?: string[];
  /** At least ONE of these words must appear in the title/description (e.g. "governor", "nigeria" for namesakes). */
  requireAny?: string[];
  /** Portraits are wanted for people (governors); for places they are excluded. */
  allowPortrait?: boolean;
  /** Minimum number of distinct name tokens that must match (people: 2, so a first name alone never matches). */
  minTokens?: number;
}

/** Chooses the best candidate, or null when nothing is trustworthy enough (then a human adds one). */
export function pickBest(cands: Candidate[], name: string, opts: PickOptions = {}): { candidate: Candidate; score: number } | null {
  const minMatch = opts.minMatch ?? 0.6;
  const minWidth = opts.minWidth ?? 800;
  const want = tokens(name);
  if (want.length === 0) return null;
  let best: { candidate: Candidate; score: number } | null = null;
  for (const c of cands) {
    if (!/^image\/(jpeg|png|webp)$/i.test(c.mime)) continue;
    if (c.width < minWidth) continue;
    if (!licenseAllowed(c.license)) continue;
    if ((opts.allowPortrait ? BAD_TITLE_PERSON : BAD_TITLE).test(c.title)) continue;
    const hay = new Set(tokens(`${c.title} ${c.description}`));
    const titleHay = new Set(tokens(c.title));
    if (opts.require?.some((r) => !tokens(r).every((t) => hay.has(t)))) continue;
    const matchedCount = want.filter((t) => hay.has(t)).length;
    const matched = matchedCount / want.length;
    if (matched < minMatch) continue;
    if (opts.minTokens && matchedCount < Math.min(opts.minTokens, want.length)) continue;
    if (opts.requireAny) {
      // Context words are checked against the RAW words (the matching tokens above drop words like "nigeria").
      const raw = new Set(`${c.title} ${c.description}`.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/));
      if (!opts.requireAny.some((w) => raw.has(w.toLowerCase()))) continue;
    }
    const inTitle = want.filter((t) => titleHay.has(t)).length / want.length;
    const score = matched * 10 + inTitle * 5 + Math.max(0, 5 - c.index) * 0.5 + (c.width >= 1600 ? 1 : 0) + (c.width >= c.height ? 0.5 : 0);
    if (!best || score > best.score) best = { candidate: c, score };
  }
  return best;
}

export function creditFor(c: Candidate): string {
  const who = (c.artist || "Wikimedia Commons contributor").slice(0, 120);
  return `${who} / Wikimedia Commons`;
}

/** Images may only come from https hosts or our own /images folder — never arbitrary schemes. */
export function imageUrlAllowed(url: string): boolean {
  if (/^\/images\/[\w\-./]+\.(jpe?g|png|webp|avif)$/i.test(url) && !url.includes("..")) return true;
  try { const u = new URL(url); return u.protocol === "https:"; } catch { return false; }
}

/** Search queries to try, most specific first. */
/** "Dr. Ahmadu Fintiri (Minister)" → "Ahmadu Fintiri": titles and brackets removed before searching. */
export function personSearchName(name: string): string {
  return name.replace(/\([^)]*\)/g, " ").replace(/\b(dr|prof|engr|chief|alhaji|alh|mallam|sen|hon|barr|rev|sir|dame|arc|mr|mrs|ms)\.?(?=\s)/gi, " ").replace(/\s+/g, " ").trim();
}

export function queriesFor(kind: "ATTRACTION" | "UNIVERSITY" | "BANNER" | "GOVERNOR" | "GOVERNMENT_HOUSE", name: string, state: string, capital?: string): string[] {
  if (kind === "GOVERNOR") {
    const n = personSearchName(name);
    // The FCT has no governor: it is run by a Minister appointed by the President, and that is how Commons describes him.
    if (/^federal capital territory$/i.test(state.trim())) return [`${n} Minister Federal Capital Territory`, `${n} Nigeria`, n];
    return [`${n} governor ${state}`, `${n} Nigeria`, n];
  }
  if (kind === "GOVERNMENT_HOUSE") {
    // The FCT is run from the FCT Administration headquarters; states have a Government House in their capital.
    if (/^federal capital territory$/i.test(state.trim())) return ["Federal Capital Territory Administration Abuja", "FCT Administration headquarters Abuja", "FCTA Secretariat Abuja"];
    return [`Government House ${capital ?? ""} ${state} Nigeria`.replace(/\s+/g, " "), `${state} State Government House`, capital ? `Government House ${capital}` : ""].filter(Boolean);
  }
  if (kind === "BANNER") return [`${state} State Nigeria`, capital ? `${capital} Nigeria` : ""].filter(Boolean);
  return [`${name} ${state} Nigeria`, `${name} Nigeria`];
}
