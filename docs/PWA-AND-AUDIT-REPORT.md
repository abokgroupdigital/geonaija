# GeoNaija — PWA, SI navigation and engineering audit report (2026-12-01)

## Audit findings
| Area | Finding | Action |
|---|---|---|
| SI suggestion chips | Already wired in-page (`pick()` → send in a new activity, or open Trip). No redirect to `/`. | Kept; locked in with tests (`tests/si-navigation.test.ts`). |
| SI Discovery "Interactive Atlas" card | Linked to bare `/`. | Now `/#atlas`; the homepage map has `id="atlas"`. |
| SI sidebar | Website links already removed; flex-column layout with independently scrolling history already present. | Kept; tested in code. |
| SI chat errors | Classified (rate limit, auth, model, timeout, network…) with safe messages and codes. | Kept. |
| PWA | Manifest + basic worker existed. No install prompt, no iOS guide, worker cached any navigation (including `/si`), `/learn` in shell (route removed), offline page needed JS chunks. | Rebuilt (below). |
| Dependencies | 17 advisories incl. critical `next` and `cross-spawn`. | `npm audit fix` → `next` 16.4.6; criticals gone. |
| Headers | None. | Added `nosniff`, `Referrer-Policy`, `X-Frame-Options: SAMEORIGIN`. |

## PWA implementation
- `app/manifest.ts`, `lib/seo.ts`: ivory background `#F7F3EA`, forest-green theme, standalone, maskable icon, shortcuts (SI, States, Games).
- `public/sw.js` (v5): precache offline page + icons; public pages network-first with offline copy; `/_next/static` cache-first; images/fonts/data stale-while-revalidate; never handles `/api`, `/si`, `/admin`, `/sign-*`, non-GET, cross-origin; refuses `private`/`no-store`/signed-in responses; deletes old `geonaija-*` caches.
- `public/offline.html`: standalone branded page, Retry button, honest statement that SI needs a connection.
- `lib/pwa/install.ts` (rules), `app/components/pwa/install-store.ts` (browser events), `InstallPrompt.tsx` (card), `InstallButton.tsx` (footer + SI header).
- Behaviour: card after 20 s + one interaction; never on `/si`, `/admin`, sign-in; 14-day cooldown after Maybe Later; 30 days after native dismissal; installed only when `appinstalled` fires or the app runs standalone; iOS gets Share → Add to Home Screen → Add steps.
- `next.config.ts`: `/sw.js` served no-cache with `Service-Worker-Allowed`; `/offline` redirects to `/offline.html` (the old `app/offline` page was removed).

## Verification actually run
- `tsc --noEmit`: pass. `eslint`: pass.
- `npm test`: 201 tests, 179 pass, 0 fail, 22 skipped (existing integration tests needing extra env). 25 new tests: install rules, service worker in a sandbox with fake Cache Storage, install card in jsdom (Chromium, iOS, installed Android, installed iOS), SI chips/sidebar.
- Production build: **passes on a scratch copy** with Google Fonts stubbed and a local seeded PostgreSQL 16 (27 pages). Not runnable unmodified in the sandbox (fonts.googleapis.com and binaries.prisma.sh blocked).
- Live `next start`: main pages 200; manifest, `offline.html`, `robots.txt`, sitemap 200; `/sw.js` headers; security headers; `/admin` → sign-in redirect; cron 401; documents API 401; anonymous chat rate limit (429 after 7/min); invalid chat body 400.
- Chat pipeline against a **mock** OpenAI-compatible provider: answer returned, saved, listed, reopened, follow-up works.

## NOT verified (needs your environment)
- Any real browser: Chrome/Edge native install, Safari Add to Home Screen, Lighthouse PWA audit, real offline in an installed app.
- Android/iPhone/tablet layout, touch targets, overflow (reviewed in code only). `npm run e2e:games` needs Chrome.
- Real AI providers (no keys), streaming (the API returns JSON, not a stream), image attachments with a vision model.
- Supabase/Clerk/S3 integrations, admin actions with a signed-in admin.
- Atlas/States/Resources/Compare/Games data correctness: not audited beyond routes returning 200 on the seeded dev DB.
- File-upload validation and XSS review were not performed beyond existing tests.

## Remaining issues
- `npm audit`: 9 left (4 low, 5 high): `prisma` CLI chain (`@prisma/config`, `effect`), `pptxgenjs`→`image-size` and `katex` packages need major-version bumps; review before upgrading.
- No Content-Security-Policy yet (needs an audit of Clerk, GA, tile hosts).
- Rate limiting is per server instance (documented in `lib/security/ratelimit.ts`).
- "Explore Enugu State" asks SI rather than opening `/states/Enugu`; SI answers from the database when an AI model is configured.
- `package.json`: `jsdom` added as a dev dependency for component tests.
