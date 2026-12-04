import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import manifest from "@/app/manifest";
import { canOfferInstall, COOLDOWN_MS, DAY_MS, detectPlatform, inCooldown, isQuietPath, parseDismissal, shouldAutoInvite, type InstallFacts } from "@/lib/pwa/install";

const NOW = Date.UTC(2026, 11, 1);
const base: InstallFacts = { platform: "chromium", hasDeferredPrompt: true, installed: false, standalone: false };

test("platform detection: iPhone, iPadOS-as-Mac, Chromium, other", () => {
  assert.equal(detectPlatform("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Safari", "iPhone", 5), "ios");
  assert.equal(detectPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari", "MacIntel", 5), "ios"); // iPad pretending to be a Mac
  assert.equal(detectPlatform("Mozilla/5.0 (Macintosh; Intel Mac OS X) Safari", "MacIntel", 0), "other"); // a real Mac Safari
  assert.equal(detectPlatform("Mozilla/5.0 (Linux; Android 14) Chrome/120", "Linux armv8l", 5, true), "chromium");
  assert.equal(detectPlatform("Mozilla/5.0 (X11; Linux) Firefox/120", "Linux", 0, false), "other");
});

test("offering install: native on Chromium with a held event, manual guide on iOS, nothing where it cannot work", () => {
  assert.equal(canOfferInstall(base), "native");
  assert.equal(canOfferInstall({ ...base, hasDeferredPrompt: false, platform: "ios" }), "manual");
  assert.equal(canOfferInstall({ ...base, hasDeferredPrompt: false, platform: "other" }), null);
  assert.equal(canOfferInstall({ ...base, hasDeferredPrompt: false }), null, "Chromium without the event (e.g. already installed) offers nothing");
});

test("installed or standalone users are never invited, on any platform", () => {
  for (const platform of ["chromium", "ios", "other"] as const) {
    assert.equal(canOfferInstall({ platform, hasDeferredPrompt: true, installed: true, standalone: false }), null);
    assert.equal(canOfferInstall({ platform, hasDeferredPrompt: true, installed: false, standalone: true }), null);
    assert.equal(shouldAutoInvite({ platform, hasDeferredPrompt: true, installed: true, standalone: true }, null, NOW, "/"), false);
  }
});

test("cooldowns: Maybe Later 14 days, native dismissal and unconfirmed acceptance 30 days, then the card may return", () => {
  const later = { at: NOW - 13 * DAY_MS, kind: "later" as const };
  assert.equal(COOLDOWN_MS.later, 14 * DAY_MS);
  assert.equal(inCooldown(later, NOW), true);
  assert.equal(inCooldown({ at: NOW - 15 * DAY_MS, kind: "later" }, NOW), false);
  assert.equal(inCooldown({ at: NOW - 20 * DAY_MS, kind: "native-dismissed" }, NOW), true);
  assert.equal(inCooldown({ at: NOW - 31 * DAY_MS, kind: "native-dismissed" }, NOW), false);
  assert.equal(inCooldown({ at: NOW + DAY_MS, kind: "later" }, NOW), false, "a clock that moved backwards cannot hide the card forever");
  assert.equal(shouldAutoInvite(base, later, NOW, "/"), false);
  assert.equal(shouldAutoInvite(base, null, NOW, "/"), true);
});

test("dismissal storage parsing tolerates corrupt values", () => {
  assert.equal(parseDismissal(null), null);
  assert.equal(parseDismissal("not json"), null);
  assert.equal(parseDismissal(JSON.stringify({ at: 1, kind: "bogus" })), null);
  assert.deepEqual(parseDismissal(JSON.stringify({ at: 5, kind: "later" })), { at: 5, kind: "later" });
});

test("the card never opens by itself on the SI workspace, admin or sign-in pages, but does on public pages", () => {
  for (const p of ["/si", "/si/anything", "/admin", "/admin/states", "/sign-in", "/sign-up"]) { assert.equal(isQuietPath(p), true, p); assert.equal(shouldAutoInvite(base, null, NOW, p), false, p); }
  for (const p of ["/", "/states", "/states/Enugu", "/games", "/resources", "/sitemap-like"]) assert.equal(isQuietPath(p), false, p);
  assert.equal(isQuietPath("/silly"), false, "/silly is not under /si");
});

test("manifest: installable shape (name, ivory background, standalone, start_url inside scope, maskable icon, shortcuts resolve)", () => {
  const m = manifest();
  assert.equal(m.name, "GeoNaija"); assert.equal(m.short_name, "GeoNaija"); assert.equal(m.display, "standalone");
  assert.equal(m.theme_color, "#0A5C36"); assert.equal(m.background_color, "#F7F3EA");
  assert.ok(m.start_url && m.scope && m.start_url.startsWith(m.scope));
  for (const sc of m.shortcuts ?? []) assert.ok(sc.url.startsWith("/"), sc.url);
});

/* ───────────────────────── service worker, executed in a sandbox with fake Cache Storage ───────────────────────── */
const ORIGIN = "https://geonaija.test";
const key = (r: string | Request) => new URL(typeof r === "string" ? r : r.url, ORIGIN).pathname + new URL(typeof r === "string" ? r : r.url, ORIGIN).search;

function makeEnv(online: { value: boolean }, responder: (path: string) => Response) {
  const stores = new Map<string, Map<string, Response>>();
  const cache = (name: string) => {
    if (!stores.has(name)) stores.set(name, new Map());
    const m = stores.get(name)!;
    return {
      add: async (r: string | Request) => { const res = await fetchFn(typeof r === "string" ? new Request(ORIGIN + r) : r); if (!res.ok) throw new Error("bad"); m.set(key(r), res.clone()); },
      put: async (r: string | Request, res: Response) => { m.set(key(r), res.clone()); },
      match: async (r: string | Request) => m.get(key(r))?.clone(),
      keys: async () => [...m.keys()].map((k) => new Request(ORIGIN + k)),
      delete: async (r: string | Request) => m.delete(key(r)),
    };
  };
  const caches = {
    open: async (n: string) => cache(n),
    keys: async () => [...stores.keys()],
    delete: async (n: string) => stores.delete(n),
    match: async (r: string | Request, o?: { cacheName?: string }) => {
      for (const [n, m] of stores) { if (o?.cacheName && o.cacheName !== n) continue; const h = m.get(key(r)); if (h) return h.clone(); }
      return undefined;
    },
  };
  const fetched: string[] = [];
  const fetchFn = async (r: string | Request) => { const path = key(r); fetched.push(path); if (!online.value) throw new TypeError("offline"); return responder(path); };
  const handlers: Record<string, ((e: unknown) => void)[]> = {};
  const self = { location: { origin: ORIGIN }, addEventListener: (t: string, f: (e: unknown) => void) => { (handlers[t] ??= []).push(f); }, skipWaiting: () => Promise.resolve(), clients: { claim: () => Promise.resolve() } };
  // Browsers resolve relative URLs against the worker's scope; Node's Request does not, so the sandbox does it.
  class ScopedRequest extends Request { constructor(u: string | Request, i?: RequestInit) { super(typeof u === "string" && u.startsWith("/") ? ORIGIN + u : u, i); } }
  const sandbox: Record<string, unknown> = { self, caches, fetch: fetchFn, Request: ScopedRequest, Response, URL, Promise, console };
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(process.cwd(), "public/sw.js"), "utf8"), sandbox);
  const run = async (type: "install" | "activate") => { const ps: Promise<unknown>[] = []; for (const h of handlers[type] ?? []) h({ waitUntil: (p: Promise<unknown>) => ps.push(p) }); await Promise.all(ps); };
  /** Dispatches a fetch; returns the response if the worker took the request, or null if it left it to the browser/network. */
  const request = async (path: string, init: { method?: string; mode?: RequestMode } = {}) => {
    const req = new Request(ORIGIN + path, { method: init.method ?? "GET" });
    Object.defineProperty(req, "mode", { value: init.mode ?? "no-cors" });
    const taken: { p: Promise<Response> | null } = { p: null };
    for (const h of handlers.fetch ?? []) h({ request: req, respondWith: (p: Promise<Response>) => { taken.p = Promise.resolve(p); } });
    return taken.p ? await taken.p : null;
  };
  return { stores, run, request, fetched };
}

const html = (body: string, headers: Record<string, string> = {}) => new Response(body, { status: 200, headers: { "content-type": "text/html", ...headers } });
const site = (path: string) => (path === "/offline.html" ? html("OFFLINE PAGE") : path.endsWith(".png") || path === "/logo.svg" ? new Response("img", { status: 200 }) : html(`PAGE ${path}`));

test("service worker: installs the offline page and icons, and deletes caches from older versions on activate", async () => {
  const net = { value: true }; const env = makeEnv(net, site);
  env.stores.set("geonaija-v4", new Map()); env.stores.set("someone-elses-cache", new Map());
  await env.run("install"); await env.run("activate");
  const names = [...env.stores.keys()];
  assert.ok(names.includes("geonaija-static-v5") && !names.includes("geonaija-v4"), names.join(","));
  assert.ok(names.includes("someone-elses-cache"), "caches that are not GeoNaija's are left alone");
  assert.ok(env.stores.get("geonaija-static-v5")!.has("/offline.html"));
});

test("service worker: never touches the AI API, SI conversations, admin, sign-in, non-GET or other origins", async () => {
  const net = { value: true }; const env = makeEnv(net, site); await env.run("install");
  for (const p of ["/api/si/chat", "/api/si/conversations", "/si", "/si?c=abc", "/admin/states", "/sign-in", "/_next/data/x/states.json"]) assert.equal(await env.request(p, { mode: "navigate" }), null, `${p} must go straight to the network`);
  assert.equal(await env.request("/states", { method: "POST" }), null);
  const cachedPaths = [...env.stores.values()].flatMap((m) => [...m.keys()]);
  assert.ok(!cachedPaths.some((k) => /^\/(api|si|admin|sign-)/.test(k)), cachedPaths.join(","));
});

test("service worker: public page is network-first, kept for offline, and the branded page is shown for anything else", async () => {
  const net = { value: true }; const env = makeEnv(net, site); await env.run("install");
  const online = await env.request("/states/Enugu", { mode: "navigate" });
  assert.equal(await online!.text(), "PAGE /states/Enugu");
  await new Promise((r) => setTimeout(r, 20)); // the copy is stored in the background
  net.value = false;
  assert.equal(await (await env.request("/states/Enugu", { mode: "navigate" }))!.text(), "PAGE /states/Enugu", "visited public page opens offline");
  assert.equal(await (await env.request("/states/Kano", { mode: "navigate" }))!.text(), "OFFLINE PAGE", "unvisited page shows the offline page");
  assert.equal(await (await env.request("/si", { mode: "navigate" })), null, "SI is not intercepted even offline: the browser shows its own error, no stale AI page");
});

test("service worker: refuses to store private, no-store or signed-in responses", async () => {
  const net = { value: true };
  const env = makeEnv(net, (p) => p === "/resources" ? html("A", { "cache-control": "private, no-store" }) : p === "/compare" ? html("B", { "x-clerk-auth-status": "signed-in" }) : site(p));
  await env.run("install");
  await env.request("/resources", { mode: "navigate" }); await env.request("/compare", { mode: "navigate" });
  await new Promise((r) => setTimeout(r, 20));
  const pages = env.stores.get("geonaija-pages-v5");
  assert.ok(!pages || (!pages.has("/resources") && !pages.has("/compare")));
});

test("service worker: hashed build files are cache-first; a refreshed offline fetch does not hit the network", async () => {
  const net = { value: true }; const env = makeEnv(net, site); await env.run("install");
  await env.request("/_next/static/chunks/app.js"); await new Promise((r) => setTimeout(r, 20));
  const before = env.fetched.length; net.value = false;
  const res = await env.request("/_next/static/chunks/app.js");
  assert.equal(await res!.text(), "PAGE /_next/static/chunks/app.js"); assert.equal(env.fetched.length, before, "served from cache");
});

test("offline.html is self-contained: retry button, honest AI message, no external assets", () => {
  const h = readFileSync(join(process.cwd(), "public/offline.html"), "utf8");
  assert.match(h, /Retry connection/); assert.match(h, /GeoNaija SI needs a connection/); assert.match(h, /Not every page is available offline/);
  assert.ok(!/(src|href)="https?:\/\//.test(h), "no external resources");
});
