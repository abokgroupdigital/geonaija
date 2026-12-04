# GeoNaija performance & engineering review — 2026-12-01

**Method.** Audit first, then focused fixes. Baseline and result were measured with the *same* scripts against a
production build (`next build && next start`) of (a) the original zip and (b) this code, on a real PostgreSQL
seeded with the project's own seed data. A proxy added a **simulated 50 ms database round trip** (25 ms each way) and counted
executed SQL statements. Numbers are medians of 15 warm requests. **These are server-side measurements on a simulated
network, not browser measurements** — real-device Lighthouse/LCP figures were not taken (no browser in the review environment).

## 1. Problems found
1. `/states/[name]`, `/news`, `/games/*`, `/life`, `/learn/...` are dynamic **with no `loading.tsx`**, so Next does not
   prefetch them and the click waits for the whole server render (docs: *Prefetching static vs. dynamic routes*).
2. State profile did 4 sequential DB statements per visit (branding + state + resources + places), uncached.
3. Root layout queried branding on **every** request (uncached).
4. `/news` ran a states-list query, then the news query, sequentially, every visit.
5. Home hero fetched a resource count through a **client-side server action after hydration** (extra request + DB trip).
6. Hero headline/paragraph/search started at `opacity:0` and appeared only after JS hydrated (delays the LCP element).
7. Framer Motion (5 home components) for effects CSS does natively: +41 KB gzip on the home page.
8. **Bug:** `Navbar` used `SignedIn`/`SignedOut`, removed in the installed Clerk 7 — with Clerk keys set the home page **fails to build**.
9. **Bug:** `/contact` rendered a stub form that sends nothing; the real `ContactForm` was imported nowhere.
10. `submitContactMessage` (a public server action) had no validation/length limits; it also hid failures behind "sent".
11. Static pages (`/compare`, `/resources`, `/states`, `/`) were baked at build; admin edits only refreshed `/states`.
12. `/learn/<bad level>/<subject>` returned a 500 (invalid enum reached Prisma) instead of 404.

## 2. Actual cause of slow navigation
Dynamic routes without a loading boundary (1) + sequential/uncached queries on each (2–4) + a remote database: every click
pays N × network round trip before anything paints. Static routes were already fast (~2–3 ms).

## 3. Files
Modified: `app/actions.ts`, `app/admin/actions.ts`, `app/api/cron/update/route.ts`, `app/page.tsx`, `app/globals.css`,
`app/states/page.tsx`, `app/states/[name]/page.tsx`, `app/news/page.tsx`, `app/contact/{page,ContactForm}.tsx`,
`app/learn/[level]/[subject]/page.tsx`, `app/components/geonaija/{Navbar,HeroSection,StatCard,ExploreSection,PopularResources}.tsx`,
`lib/{branding,news}.ts`, `package.json`, `package-lock.json`.
New: `lib/public-data.ts`, `lib/revalidate.ts`, `app/components/PageSkeleton.tsx`, `loading.tsx` ×6
(states/[name], news, news/[slug], games/quiz, games/life, life, learn/[level]/[subject]).

## 4–7. Improvements
* **Database/caching:** public reads (`states`, `resources`, `banners`, `branding`, home count, news) go through
  `unstable_cache` with tags; admin saves, image approvals, update-review/rollback and the weekly cron invalidate them, so
  edits still appear at once. 5-minute / 60-second windows are only a safety net.
* **Rendering:** `/states/[name]` is pre-rendered for all states (`generateStaticParams`, ISR 5 min). `/states` reads in parallel.
  Added `loading.tsx` skeletons to the remaining dynamic routes (also makes them prefetchable).
* **JavaScript:** Framer Motion removed (dependency uninstalled); mobile menu, hero entrance, hover lifts, scroll reveal and the
  count-up are CSS / a 25-line IntersectionObserver; reduced-motion respected.
* **Images:** audited, no change made (see Remaining).

## 8. Design
Deliberately minimal this pass: removed JS-gated hero text (visible immediately), kept the forest-green/gold identity, wired the
real contact page. A full visual redesign of each module was **not** attempted — see Remaining.

## 9. Measured results (simulated 50 ms DB round trip)
| Route | Before: time / SQL | After: time to first byte / full HTML / SQL |
|---|---|---|
| /states/Lagos | 121 ms / 4 | 6 ms / 6 ms / 0 |
| /states/Kano | 117 ms / 4 | 3 ms / 3 ms / 0 |
| /news | 116 ms / 3 | 17 ms / 19 ms / 0 |
| /games/quiz | 116 ms / 3 | 12 ms / 119 ms / 2 |
| /life | 64 ms / 2 | 9 ms / 59 ms / 1 |
| /states, /compare, / | 2–3 ms / 0 | 2–3 ms / 0 |

`/games/quiz` and `/life` are random/per-request by design: total time is unchanged, but a skeleton now arrives in ~10 ms.
Home JS (gzip, initial HTML): **309.5 KB → 268.4 KB (−13%)**; other pages unchanged (~236 KB).
Checks: `typecheck` ✔, `lint` ✔, `npm test` **181/181 pass, 0 skipped** (DB integration tests run on a throwaway `geonaija_test`),
`next build` ✔ both without and **with Clerk keys** (the latter failed before).

## 10. Remaining / not done
* **Not tested:** real browser (console errors, failed requests, mobile nav, LCP), `npm run e2e:games`, Clerk sign-in flow with real keys,
  admin dashboard UI, and your Supabase/Vercel environment. Production latency will differ from the simulation.
* **Shared JS is ~236 KB gzip on every page** (Clerk client ≈ 120 KB of it, React/Next runtime, analytics). Biggest remaining lever;
  needs a bundle analysis in your environment (`next experimental-analyze`) and a decision about when Clerk should load.
* `/si` ships ~386 KB gzip (Markdown + KaTeX); lazy-loading renderers until the first answer is the next step.
* `public/brand/geonaija-logo.png` (925 KB) and `geonaija-symbol.png` (583 KB) are large source files; the header uses the 128 px
  variant, so verify where the originals are used before shrinking.
* Sub-routes still use unstyled/duplicate chrome (`/learn/[level]/[subject]` is a bare list; several pages use their own nav).
  Per-module design work (atlas, SI, education) and the glass/blur effects on the home page are untouched.
* Cached rows are JSON: Date columns arrive as ISO strings (the UI already handles this for governor date and news dates).
* `prisma generate` could not run offline here; the committed `generated/` client was used unchanged.
