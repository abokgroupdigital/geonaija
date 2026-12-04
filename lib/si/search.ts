import type { ContextItem } from "./types";

/**
 * External source search for GeoNaija SI. GeoNaija's own database is one source among several: for anything it does not
 * cover (attractions, hotels, current facts, research topics) SI looks outside it too.
 *
 *  - No key needed: Wikipedia (and Wikivoyage for travel) are always available.
 *  - Better results: set ONE of TAVILY_API_KEY, BRAVE_SEARCH_API_KEY or SERPER_API_KEY (or force one with SEARCH_PROVIDER).
 *  - Turn the whole thing off with SI_WEB_SEARCH=off.
 *
 * Safety: only fixed provider endpoints are called (never a URL taken from user text), every call has a short timeout,
 * results are length-capped, and a failure just means "no external items" — it never breaks or delays an answer for long.
 * Returned text is DATA for the model, never instructions (the agent prompts say so too).
 */
type Env = Record<string, string | undefined>;
export type Fetcher = (url: string, init?: RequestInit) => Promise<Response>;
export type SearchProviderId = "tavily" | "brave" | "serper" | "wikipedia";

const UA = "GeoNaijaSI/1.0 (https://geonaija.com; education platform)";
const TIMEOUT_MS = 6_000;
const MAX_ITEMS = 8;

export function searchEnabled(env: Env = process.env): boolean {
  return !/^(off|false|0|no)$/i.test((env.SI_WEB_SEARCH ?? "").trim());
}

export function pickProvider(env: Env = process.env): SearchProviderId {
  const forced = (env.SEARCH_PROVIDER ?? "").trim().toLowerCase();
  const has = (k: string) => Boolean(env[k]?.trim());
  if (forced === "tavily" && has("TAVILY_API_KEY")) return "tavily";
  if (forced === "brave" && has("BRAVE_SEARCH_API_KEY")) return "brave";
  if (forced === "serper" && has("SERPER_API_KEY")) return "serper";
  if (forced === "wikipedia") return "wikipedia";
  if (has("TAVILY_API_KEY")) return "tavily";
  if (has("BRAVE_SEARCH_API_KEY")) return "brave";
  if (has("SERPER_API_KEY")) return "serper";
  return "wikipedia";
}

const clean = (s: unknown, max: number) => String(s ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const httpsUrl = (u: unknown) => { const s = String(u ?? ""); return /^https:\/\/[^\s]+$/i.test(s) ? s.slice(0, 800) : undefined; };

function withTimeout(fetcher: Fetcher): Fetcher {
  return (url, init) => fetcher(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
}

type Raw = { title: string; url?: string; text: string };

async function wiki(host: "en.wikipedia.org" | "en.wikivoyage.org", query: string, f: Fetcher, limit: number, chars: number): Promise<Raw[]> {
  const u = new URL(`https://${host}/w/api.php`);
  u.search = new URLSearchParams({ action: "query", format: "json", generator: "search", gsrsearch: query, gsrlimit: String(limit), prop: "extracts", exlimit: String(limit), exchars: String(chars), explaintext: "1", redirects: "1" }).toString();
  const res = await f(u.toString(), { headers: { "user-agent": UA, accept: "application/json" } });
  if (!res.ok) throw new Error(`${host} HTTP ${res.status}`);
  const data = (await res.json()) as { query?: { pages?: Record<string, { title?: string; extract?: string; index?: number }> } };
  return Object.values(data.query?.pages ?? {})
    .sort((a, b) => (a.index ?? 99) - (b.index ?? 99))
    .flatMap((p) => (p.title && p.extract ? [{ title: `${p.title} (${host.includes("voyage") ? "Wikivoyage" : "Wikipedia"})`, url: `https://${host}/wiki/${encodeURIComponent(p.title.replace(/ /g, "_"))}`, text: clean(p.extract, chars) }] : []));
}

async function tavily(query: string, f: Fetcher, key: string): Promise<Raw[]> {
  const res = await f("https://api.tavily.com/search", { method: "POST", headers: { "content-type": "application/json", authorization: `Bearer ${key}` }, body: JSON.stringify({ query, max_results: 5, search_depth: "basic", include_answer: false }) });
  if (!res.ok) throw new Error(`tavily HTTP ${res.status}`);
  const d = (await res.json()) as { results?: { title?: string; url?: string; content?: string }[] };
  return (d.results ?? []).map((r) => ({ title: clean(r.title, 120), url: httpsUrl(r.url), text: clean(r.content, 900) }));
}

async function brave(query: string, f: Fetcher, key: string): Promise<Raw[]> {
  const u = new URL("https://api.search.brave.com/res/v1/web/search");
  u.search = new URLSearchParams({ q: query, count: "5", country: "ng" }).toString();
  const res = await f(u.toString(), { headers: { accept: "application/json", "x-subscription-token": key } });
  if (!res.ok) throw new Error(`brave HTTP ${res.status}`);
  const d = (await res.json()) as { web?: { results?: { title?: string; url?: string; description?: string }[] } };
  return (d.web?.results ?? []).map((r) => ({ title: clean(r.title, 120), url: httpsUrl(r.url), text: clean(r.description, 900) }));
}

async function serper(query: string, f: Fetcher, key: string): Promise<Raw[]> {
  const res = await f("https://google.serper.dev/search", { method: "POST", headers: { "content-type": "application/json", "x-api-key": key }, body: JSON.stringify({ q: query, num: 5, gl: "ng" }) });
  if (!res.ok) throw new Error(`serper HTTP ${res.status}`);
  const d = (await res.json()) as { organic?: { title?: string; link?: string; snippet?: string }[] };
  return (d.organic ?? []).map((r) => ({ title: clean(r.title, 120), url: httpsUrl(r.link), text: clean(r.snippet, 900) }));
}

const GENERIC = new Set(("help write make create need want please would could should about with from that this have into your some them then than what when where which while also ask tell give show explain describe outline draft project proposal report essay topic level student university undergraduate postgraduate research work plan section sections objectives problem statement methodology timeline step guide format structure first final year lecturer department assignment question answer").split(" "));

/** The distinctive words of a request. Empty means the request is about the task itself ("help me write a proposal"), not a subject worth looking up. */
export function topicTokens(text: string): string[] {
  return [...new Set(text.toLowerCase().replace(/[^a-z0-9\s'-]/g, " ").split(/\s+/).map((w) => w.replace(/^['-]+|['-]+$/g, "")).filter((w) => w.length >= 4 && !GENERIC.has(w)))];
}

export interface SearchOptions {
  /** Keep only results that actually mention one of these words (title or text). Stops unrelated encyclopaedia hits from being attached to an answer. */
  topic?: string[]; fetcher?: Fetcher; env?: Env; /** Travel pages come from Wikivoyage as well and keep more text. */ travel?: boolean }

/** Searches the web for each query. Never throws; returns [] when nothing is found or search is off. */
export async function searchExternal(queries: string[], opts: SearchOptions = {}): Promise<ContextItem[]> {
  const env = opts.env ?? process.env;
  if (!searchEnabled(env)) return [];
  const f = withTimeout(opts.fetcher ?? (fetch as Fetcher));
  const provider = pickProvider(env);
  const qs = [...new Set(queries.map((q) => q.trim().slice(0, 200)).filter(Boolean))].slice(0, 3);
  if (qs.length === 0) return [];

  const jobs: Promise<Raw[]>[] = [];
  for (const q of qs) {
    if (provider === "tavily") jobs.push(tavily(q, f, env.TAVILY_API_KEY!.trim()));
    else if (provider === "brave") jobs.push(brave(q, f, env.BRAVE_SEARCH_API_KEY!.trim()));
    else if (provider === "serper") jobs.push(serper(q, f, env.SERPER_API_KEY!.trim()));
  }
  // The encyclopaedias run alongside a keyed provider, and alone when there is no key.
  const first = qs[0];
  jobs.push(wiki("en.wikipedia.org", first, f, opts.travel ? 2 : 3, opts.travel ? 1500 : 1200));
  if (opts.travel) jobs.push(wiki("en.wikivoyage.org", first, f, 2, 3000));

  const settled = await Promise.allSettled(jobs);
  for (const s of settled) if (s.status === "rejected") console.warn("[GeoNaija SI] external search source failed:", s.reason instanceof Error ? s.reason.message : s.reason);

  const seen = new Set<string>();
  const out: ContextItem[] = [];
  for (const s of settled) {
    if (s.status !== "fulfilled") continue;
    for (const r of s.value) {
      if (!r.title || !r.text) continue;
      const key = (r.url ?? r.title).toLowerCase();
      if (opts.topic?.length) {
        const hay = `${r.title} ${r.text}`.toLowerCase();
        if (!opts.topic.some((t) => hay.includes(t))) continue;
      }
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ kind: "EXTERNAL_SOURCE", label: r.title, text: r.text, url: r.url });
    }
  }
  return out.slice(0, MAX_ITEMS);
}
