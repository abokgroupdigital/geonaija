import { contentHash } from "./hash";

export interface FetchedDocument {
  url: string;
  title: string | null;
  text: string;
  httpStatus: number;
  contentHash: string;
}

export type CollectErrorKind = "TIMEOUT" | "RATE_LIMITED" | "ACCESS_DENIED" | "ROBOTS" | "HTTP" | "TOO_LARGE" | "UNSUPPORTED" | "NETWORK";

export class CollectError extends Error {
  constructor(public readonly kind: CollectErrorKind, message: string, public readonly retryable = false) {
    super(message);
    this.name = "CollectError";
  }
}

export interface CollectorOptions {
  fetchImpl?: typeof fetch;
  userAgent?: string;
  timeoutMs?: number;
  maxBytes?: number;
  maxRetries?: number;
  sleep?: (ms: number) => Promise<void>;
}

const DEFAULT_UA = "GeoNaijaDataBot/1.0 (+https://geonaija.com; official-source verification)";
const ALLOWED_TYPES = /(text\/html|application\/json|application\/xml|text\/xml|application\/rss\+xml|application\/atom\+xml|text\/plain|text\/csv)/i;

/** Minimal robots.txt check for our user-agent (and *). Returns true when allowed. */
export function robotsAllows(robotsTxt: string, path: string, ua = "geonaijadatabot"): boolean {
  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let cur: (typeof groups)[number] | null = null;
  let lastWasAgent = false;
  for (const raw of robotsTxt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    if (!line) continue;
    const [k, ...rest] = line.split(":");
    const key = k.trim().toLowerCase();
    const val = rest.join(":").trim();
    if (key === "user-agent") {
      if (!cur || !lastWasAgent) { cur = { agents: [], rules: [] }; groups.push(cur); }
      cur.agents.push(val.toLowerCase());
      lastWasAgent = true;
    } else if ((key === "allow" || key === "disallow") && cur) {
      cur.rules.push({ allow: key === "allow", path: val });
      lastWasAgent = false;
    } else lastWasAgent = false;
  }
  const specific = groups.filter((g) => g.agents.some((a) => a !== "*" && ua.includes(a)));
  const chosen = specific.length ? specific : groups.filter((g) => g.agents.includes("*"));
  let best: { allow: boolean; len: number } | null = null;
  for (const g of chosen) {
    for (const r of g.rules) {
      if (r.path === "") continue; // empty Disallow = allow all
      const pat = r.path.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$");
      if (new RegExp("^" + pat).test(path) && (!best || r.path.length > best.len || (r.path.length === best.len && r.allow))) {
        best = { allow: r.allow, len: r.path.length };
      }
    }
  }
  return best ? best.allow : true;
}

export function htmlToText(html: string): { title: string | null; text: string } {
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, " ").trim() ?? null;
  const text = html
    .replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/(p|div|li|tr|h[1-6]|br|section|article)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
  return { title, text };
}

export async function collect(url: string, opts: CollectorOptions = {}): Promise<FetchedDocument> {
  const f = opts.fetchImpl ?? fetch;
  const ua = opts.userAgent ?? DEFAULT_UA;
  const timeoutMs = opts.timeoutMs ?? 15_000;
  const maxBytes = opts.maxBytes ?? 2_000_000;
  const maxRetries = opts.maxRetries ?? 2;
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));

  let u: URL;
  try { u = new URL(url); } catch { throw new CollectError("UNSUPPORTED", `Invalid URL: ${url}`); }
  if (u.protocol !== "https:" && u.protocol !== "http:") throw new CollectError("UNSUPPORTED", "Only http(s) sources are supported");

  // Respect robots.txt. If robots.txt is unreachable we proceed (standard behaviour), if it forbids us we stop.
  try {
    const rr = await f(`${u.origin}/robots.txt`, { headers: { "user-agent": ua }, signal: AbortSignal.timeout(5000) });
    if (rr.ok) {
      const txt = await rr.text();
      if (!robotsAllows(txt, u.pathname + u.search)) throw new CollectError("ROBOTS", "Blocked by robots.txt");
    }
  } catch (e) {
    if (e instanceof CollectError) throw e;
  }

  let lastErr: CollectError | null = null;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const res = await f(url, { headers: { "user-agent": ua, accept: "text/html,application/json,application/xml,text/plain" }, signal: AbortSignal.timeout(timeoutMs), redirect: "follow" });
      if (res.status === 401 || res.status === 403) throw new CollectError("ACCESS_DENIED", `Access denied (${res.status}); the engine never bypasses authentication or access controls`);
      if (res.status === 429) {
        const ra = Number(res.headers.get("retry-after"));
        lastErr = new CollectError("RATE_LIMITED", "Rate limited by source", true);
        if (attempt < maxRetries) { await sleep(Number.isFinite(ra) && ra > 0 ? Math.min(ra * 1000, 30_000) : 1000 * 2 ** attempt); continue; }
        throw lastErr;
      }
      if (res.status >= 500) {
        lastErr = new CollectError("HTTP", `Source returned ${res.status}`, true);
        if (attempt < maxRetries) { await sleep(500 * 2 ** attempt); continue; }
        throw lastErr;
      }
      if (!res.ok) throw new CollectError("HTTP", `Source returned ${res.status}`);

      const type = res.headers.get("content-type") ?? "";
      if (!ALLOWED_TYPES.test(type)) throw new CollectError("UNSUPPORTED", `Unsupported content type: ${type || "unknown"}`);
      const body = await res.text();
      if (body.length > maxBytes) throw new CollectError("TOO_LARGE", "Source document is too large");
      // Detect login/CAPTCHA walls: we record the failure, we do not try to get past them.
      if (/captcha|cf-challenge|are you a robot/i.test(body.slice(0, 5000)) && body.length < 20_000) {
        throw new CollectError("ACCESS_DENIED", "Source presented a CAPTCHA/challenge page");
      }
      const isHtml = /html/i.test(type) || /^\s*<(!doctype|html)/i.test(body);
      const { title, text } = isHtml ? htmlToText(body) : { title: null, text: body.trim() };
      return { url, title, text, httpStatus: res.status, contentHash: contentHash(text) };
    } catch (e) {
      if (e instanceof CollectError) {
        if (!e.retryable) throw e;
        lastErr = e;
        continue;
      }
      const isTimeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
      lastErr = new CollectError(isTimeout ? "TIMEOUT" : "NETWORK", e instanceof Error ? e.message : String(e), true);
      if (attempt < maxRetries) { await sleep(500 * 2 ** attempt); continue; }
    }
  }
  throw lastErr ?? new CollectError("NETWORK", "Unknown collection failure");
}
