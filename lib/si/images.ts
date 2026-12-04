import { buildSearchUrl, creditFor, imageUrlAllowed, licenseAllowed, parseCommonsResponse, tokens, USER_AGENT, type Candidate } from "@/lib/images/commons";
import { findMentionedStates } from "@/lib/rag/retrieval";
import type { ActivityId } from "./activities";
import type { ImageBlock } from "./blocks";

/**
 * Visual intelligence for SI answers.
 * Rules this file enforces (see tests/si-images.test.ts):
 *  1. Never invent a URL. Every image comes from (a) the human-approved GeoNaija photo library or (b) a live Wikimedia Commons lookup.
 *  2. Never show an image without credit + licence + source page.
 *  3. Only freely-licensed files (CC0 / CC BY / CC BY-SA / public domain) are accepted.
 *  4. A Commons image must actually match the topic (title/description words), otherwise nothing is shown. No image beats a wrong image.
 *  5. Captions describe the FILE ("File title — credit"), never assert more than the source does.
 */

const NO_IMAGE_ACTIVITIES: ActivityId[] = ["presentation", "data", "project"];
const SIMPLE_FACT = /^\s*(what|who|which)\s+(is|are|was)\s+the\s+(capital|president|governor|population|currency|language)\b/i;
const MATHY = /\b(solve|calculate|compute|equation|integral|derivative|percentage|how many|how much)\b|\d\s*[+\-*/^×÷]\s*\d/i;
const VISUAL_WORDS = /\b(picture|photo|image|diagram|map|look like|illustrat\w*|show me)\b/i;

export function shouldShowImages(message: string, activity: ActivityId): boolean {
  if (NO_IMAGE_ACTIVITIES.includes(activity)) return false;
  if (SIMPLE_FACT.test(message) && !VISUAL_WORDS.test(message)) return false;
  if (MATHY.test(message) && !VISUAL_WORDS.test(message)) return false;
  return true;
}

const LEADING = /^(?:please\s+|kindly\s+|can you\s+|could you\s+)?(?:request\s+)?(?:explain|describe|tell me about|tell me|teach me|show me|give me|information about|information on|what is|what are|how does|how do|about)\s+/i;

/** The thing the user is asking about, for an image search: a proper noun ("Mambilla Plateau") or a concept ("photosynthesis"). */
export function extractImageTopic(message: string): string | null {
  const text = message.replace(/\s+/g, " ").trim().slice(0, 400);
  // 1. Proper-noun phrase (Capitalised words), ignoring the sentence-initial word.
  const body = text.replace(LEADING, "").replace(/^(?:request )?information (?:about|on)\s+/i, "");
  const proper = [...body.matchAll(/\b([A-Z][a-zA-Z']+(?:\s+(?:of\s+|the\s+)?[A-Z][a-zA-Z']+){0,3})\b/g)].map((m) => m[1].trim());
  const strip = (p: string) => p.replace(/\s+State$/i, "").replace(/^(The|Nigeria|Nigerian)\s+/i, (m) => (m.toLowerCase().startsWith("the") ? "" : m)).trim();
  const bad = /^(Plan|Explain|Describe|Tell|Teach|Show|Give|What|How|Why|Nigeria|Nigerian|Please|Help|Act|Write|Prepare|I)$/i;
  const place = proper.map(strip).find((p) => p.length >= 4 && !bad.test(p));
  if (place) return place;
  // 2. Concept: "photosynthesis", "the water cycle".
  const m = /^(?:the\s+|a\s+|an\s+)?([a-z][a-z -]{3,40}?)(?:\s+(?:works?|to|for|and|in|is|are|of|at|so)\b|[?.,;:]|$)/i.exec(body.replace(/^how\s+/i, ""));
  const concept = m?.[1]?.trim();
  if (concept && !/^(i|me|my|you|it|this|that|there|some|any)$/i.test(concept) && concept.split(" ").length <= 4) return concept;
  return null;
}

// ── 1. Human-approved GeoNaija photo library ─────────────────────────────
interface DbState { name: string; imageUrl: string | null; imageCredit: string | null; imageLicense: string | null; imageSourceUrl: string | null }
interface DbPlace extends DbState { state: { name: string } }

export interface ImageDb {
  states(): Promise<DbState[]>;
  places(): Promise<DbPlace[]>;
}

function toBlock(r: DbState, caption: string, origin: ImageBlock["origin"] = "geonaija"): ImageBlock | null {
  if (!r.imageUrl || !r.imageCredit || !imageUrlAllowed(r.imageUrl)) return null;
  return { type: "image", url: r.imageUrl, alt: caption, caption, credit: r.imageCredit, license: r.imageLicense || "See source", sourceUrl: r.imageSourceUrl && /^https:\/\//.test(r.imageSourceUrl) ? r.imageSourceUrl : "", origin };
}

export async function libraryImages(message: string, db: ImageDb, max = 3): Promise<ImageBlock[]> {
  const [states, places] = await Promise.all([db.states(), db.places()]);
  const out: ImageBlock[] = [];
  const mentioned = findMentionedStates(message, states);
  for (const s of mentioned.slice(0, 2)) {
    const b = toBlock(s, `${s.name} State`);
    if (b) out.push(b);
  }
  const t = ` ${message.toLowerCase().replace(/[^a-z0-9\s]/g, " ")} `;
  const mentionedNames = new Set(mentioned.map((s) => s.name));
  for (const p of places) {
    if (out.length >= max) break;
    const want = tokens(p.name);
    const direct = want.length > 0 && want.every((w) => t.includes(` ${w} `));
    // "attractions of Taraba": show approved attraction photos from that state.
    const viaState = mentionedNames.has(p.state.name) && /\b(attraction|tourist|tourism|visit|trip|sights?|places?)\b/.test(t);
    if (direct || viaState) {
      const b = toBlock(p, `${p.name}, ${p.state.name} State`);
      if (b) out.push(b);
    }
  }
  return out.slice(0, max);
}

// ── 2. Wikimedia Commons (live) ───────────────────────────────────────────
const COMMONS_HOST = /^https:\/\/(?:upload|commons)\.wikimedia\.org\//;
const cache = new Map<string, { at: number; v: ImageBlock[] }>();
const TTL = 60 * 60_000;

export type Fetcher = (url: string, init?: { method?: string; headers?: Record<string, string>; signal?: AbortSignal }) => Promise<{ ok: boolean; status: number; json(): Promise<unknown>; headers: { get(n: string): string | null } }>;

function pickRelevant(cands: Candidate[], topic: string, max: number): Candidate[] {
  const want = tokens(topic);
  if (want.length === 0) return [];
  const scored: { c: Candidate; score: number }[] = [];
  for (const c of cands) {
    if (!/^image\/(jpeg|png|webp|svg\+xml)$/i.test(c.mime)) continue;
    if (c.width < 600) continue;
    if (!licenseAllowed(c.license)) continue;
    if (!c.artist && !c.title) continue;
    if (!COMMONS_HOST.test(c.thumbUrl) || !COMMONS_HOST.test(c.pageUrl)) continue;
    if (/\b(logo|flag|seal|coat of arms|banknote|stamp|signature|portrait|poster|cartoon|caricature)\b/i.test(c.title)) continue;
    const hay = new Set(tokens(`${c.title} ${c.description}`));
    const hit = want.filter((w) => hay.has(w)).length / want.length;
    if (hit < (want.length === 1 ? 1 : 0.67)) continue; // single-word topics must match exactly; longer ones need two-thirds
    scored.push({ c, score: hit * 10 + Math.max(0, 5 - c.index) * 0.5 + (c.width >= 1200 ? 1 : 0) });
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, max).map((s) => s.c);
}

async function accessible(url: string, f: Fetcher): Promise<boolean> {
  try {
    const r = await f(url, { method: "HEAD", headers: { "user-agent": USER_AGENT }, signal: AbortSignal.timeout(2500) });
    return r.ok && /^image\//i.test(r.headers.get("content-type") ?? "");
  } catch { return false; }
}

export async function commonsImages(topic: string, f: Fetcher, opts: { max?: number; kind?: "place" | "concept"; now?: number } = {}): Promise<ImageBlock[]> {
  const max = opts.max ?? 2;
  const key = `${topic.toLowerCase()}|${opts.kind ?? "place"}`;
  const now = opts.now ?? Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.at < TTL) return hit.v.slice(0, max);

  const queries = opts.kind === "concept" ? [`${topic} diagram`, topic] : [`${topic} Nigeria`, topic];
  let cands: Candidate[] = [];
  for (const q of queries) {
    try {
      // buildSearchUrl adds "filetype:bitmap"; concept diagrams are often SVG, so drop it for them.
      const url = buildSearchUrl(q, 10, 900).replace(/\+filetype%3Abitmap|%20filetype%3Abitmap/g, "");
      const res = await f(url, { headers: { "user-agent": USER_AGENT, accept: "application/json" }, signal: AbortSignal.timeout(4000) });
      if (!res.ok) continue;
      cands = parseCommonsResponse(await res.json());
      if (pickRelevant(cands, topic, 1).length) break;
    } catch { /* network/timeout: no image is the correct outcome */ }
  }
  const chosen = pickRelevant(cands, topic, max + 2);
  const checks = await Promise.all(chosen.map((c) => accessible(c.thumbUrl, f)));
  const blocks: ImageBlock[] = chosen.filter((_, i) => checks[i]).slice(0, max).map((c) => {
    const label = (c.description || c.title.replace(/\.[a-z0-9]+$/i, "")).slice(0, 140);
    return { type: "image" as const, url: c.thumbUrl, thumbUrl: c.thumbUrl, alt: label, caption: label, credit: creditFor(c), license: c.license, sourceUrl: c.pageUrl, origin: "commons" as const };
  });
  if (blocks.length) cache.set(key, { at: now, v: blocks }); // never cache "nothing": a network blip must not hide images for an hour
  if (cache.size > 300) for (const [k, v] of cache) if (now - v.at > TTL) cache.delete(k);
  return blocks;
}

/** Library photos first (human-approved), topped up from Commons. Never throws: images are an enhancement, not a dependency. */
export async function findImages(message: string, activity: ActivityId, deps: { db: ImageDb; fetch: Fetcher }): Promise<ImageBlock[]> {
  if (!shouldShowImages(message, activity)) return [];
  try {
    const lib = await libraryImages(message, deps.db, 3).catch(() => [] as ImageBlock[]);
    if (lib.length >= 2) return lib;
    const topic = extractImageTopic(message);
    if (!topic) return lib;
    const isConcept = topic === topic.toLowerCase();
    const more = await commonsImages(topic, deps.fetch, { max: 3 - lib.length, kind: isConcept ? "concept" : "place" });
    return [...lib, ...more].slice(0, 3);
  } catch { return []; }
}
