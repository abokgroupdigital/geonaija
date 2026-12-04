// GeoNaija service worker.
//  - Precaches only the offline page and the app icons.
//  - Public pages: network-first, with the last good copy as the offline fallback.
//  - Hashed build assets: cache-first. Images/fonts/public data: stale-while-revalidate.
//  - NEVER handled (always straight to the network, never stored): /api/*, /si (AI conversations), /admin, /sign-in,
//    /sign-up, /_next/data, non-GET requests, other origins, and any response marked Cache-Control: private/no-store.
// Bump VERSION to invalidate every cache; activate() deletes all caches from older versions.
const VERSION = "v5";
const STATIC_CACHE = `geonaija-static-${VERSION}`;
const PAGE_CACHE = `geonaija-pages-${VERSION}`;
const PRECACHE = ["/offline.html", "/icon-192.png", "/icon-512.png", "/logo.svg"];
const MAX_PAGES = 40;
const NEVER = [/^\/api(\/|$)/, /^\/si(\/|$)/, /^\/admin(\/|$)/, /^\/sign-(in|up)(\/|$)/, /^\/_next\/data\//, /^\/_next\/image/];
// Public, non-personalised pages that may be kept for offline reading.
const PUBLIC_PAGE = /^\/($|states(\/[^/]+)?$|resources$|compare$|games(\/[a-z-]+)?$|news(\/[^/]+)?$|about$|support$|contact$|life$)/;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((c) => Promise.all(PRECACHE.map((u) => c.add(new Request(u, { cache: "reload" })).catch(() => {})))).then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("geonaija-") && k !== STATIC_CACHE && k !== PAGE_CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("message", (event) => { if (event.data === "SKIP_WAITING") self.skipWaiting(); });

const storable = (res) => {
  if (!res || res.status !== 200 || res.type === "opaque") return false;
  const cc = (res.headers.get("cache-control") || "").toLowerCase();
  if (/(no-store|private)/.test(cc)) return false;
  if ((res.headers.get("x-clerk-auth-status") || "").toLowerCase() === "signed-in") return false; // never keep a signed-in person's page
  return !res.headers.has("set-cookie");
};

async function trim(cacheName, max) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - max; i++) await cache.delete(keys[i]);
}

async function pageStrategy(request) {
  const url = new URL(request.url);
  const cacheable = PUBLIC_PAGE.test(url.pathname);
  try {
    const res = await fetch(request);
    if (cacheable && storable(res)) {
      const copy = res.clone();
      event_waitless(caches.open(PAGE_CACHE).then(async (c) => { await c.put(url.pathname, copy); await trim(PAGE_CACHE, MAX_PAGES); }));
    }
    return res;
  } catch {
    if (cacheable) { const hit = await caches.match(url.pathname, { cacheName: PAGE_CACHE }); if (hit) return hit; }
    const offline = await caches.match("/offline.html", { cacheName: STATIC_CACHE });
    return offline || new Response("You are offline.", { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}
const event_waitless = (p) => { p.catch(() => {}); };

async function cacheFirst(request) {
  const hit = await caches.match(request, { cacheName: STATIC_CACHE });
  if (hit) return hit;
  const res = await fetch(request);
  if (storable(res)) { const copy = res.clone(); event_waitless(caches.open(STATIC_CACHE).then((c) => c.put(request, copy))); }
  return res;
}

async function staleWhileRevalidate(request) {
  const cache = await caches.open(STATIC_CACHE);
  const hit = await cache.match(request);
  const network = fetch(request).then((res) => { if (storable(res)) cache.put(request, res.clone()); return res; }).catch(() => null);
  return hit || (await network) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (NEVER.some((re) => re.test(url.pathname))) return; // private or dynamic: the browser talks to the network directly
  if (req.headers.has("range")) return;

  if (req.mode === "navigate") { event.respondWith(pageStrategy(req)); return; }
  if (url.pathname.startsWith("/_next/static/")) { event.respondWith(cacheFirst(req)); return; }
  if (/\.(?:png|jpe?g|webp|svg|ico|woff2?|json|geojson)$/i.test(url.pathname) || url.pathname.startsWith("/brand/") || url.pathname.startsWith("/data/") || url.pathname.startsWith("/images/")) {
    event.respondWith(staleWhileRevalidate(req));
  }
});
