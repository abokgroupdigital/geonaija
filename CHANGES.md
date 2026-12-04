# GeoNaija merge & build report

## 2.1.5 — 2026-12-01 — SI reliability, external sources, answer quality
- **Version:** app version is now 2.1.5 (was 0.1.0), set once in `package.json`, read through `lib/version.ts`, shown in both site footers and reported by the admin `/api/si/health` endpoint.
- **Fixed:** Plan a trip / Explore state picker was empty when one database query failed (states now load independently and fall back to the built-in 36 states + FCT).
- **Fixed:** chat returned an unreadable HTTP 500 when conversation storage was unavailable; it now answers and says the reply was not saved.
- **New:** external source search for SI (Wikipedia + Wikivoyage with no key; Tavily, Brave or Serper when a key is set; `SI_WEB_SEARCH=off` disables). Sources under answers link to the pages read.
- **Improved:** Travel, Knowledge and Project Designer prompts (real named places, realistic transport and timing, no "not in the database" wording, no leaked internal labels, no scaffolding or closing menus).
- **Fixed:** meaningless "could not independently confirm" warnings on project planning and clarifying questions; unrelated search results are no longer attached.
- **Config:** `.env.example` defaults to google / groq / openrouter and documents the search variables. Admin health endpoint also reports database and search status.
- **Fixed (auto-updater):** a scheduled cycle that could not do any work (AI providers down or rate-limited, every source unreachable, or no active sources) was recorded as COMPLETED, which postponed the next run by the full 6 months. Such cycles are now FAILED with a clear reason and are retried at the next weekly check.
- **New (SI teaching engine, see `docs/TEACHING-ENGINE.md`):** "Teach me…" now reaches the tutor (it used to hit the problem solver and show "could not independently confirm"). Interactive lessons that wait for the student, deterministic grading with misconception feedback, verified practice questions, adaptive explanations when confused, subject modes, levels, syllabus-honesty notes, graphs, and an optional private "My Learning" progress record with on/off and clear controls. One additive migration (`learning_profiles.trackProgress`).
- Details and what was not verified: `FIX-REPORT.md`.

## 2026-12-01 — PWA install experience, audit
Install card (Chromium native prompt, iOS guide, cooldowns, standalone detection), service worker v5 (never caches SI/API/admin/private responses), static branded offline page, ivory manifest + shortcuts, Atlas card → `/#atlas`, security headers, `next` upgraded to 16.4.6 (critical advisories). 25 new tests. See **`docs/PWA-AND-AUDIT-REPORT.md`** for what was and was not verified.

## 2026-12-01 — Performance & engineering review
Cached public reads (`lib/public-data.ts`, invalidated by admin actions via `lib/revalidate.ts`), ISR for all state profiles, `loading.tsx` skeletons on dynamic routes, Framer Motion removed (CSS), server-side home stats, parallel `/states` reads, cached news. Fixed: Navbar crashed with Clerk 7 (`SignedIn/SignedOut` → `Show`), `/contact` was a non-functional stub, contact action unvalidated, bad curriculum level returned 500. Removed the Learn section (`/learn`, nav/sitemap links, its server actions; `/learn/*` now redirects to `/`; curriculum table and data untouched). Measured results and what was *not* tested: **`docs/PERFORMANCE-REPORT.md`**.

## 2026-11-28 — SI redesign: premium three-column workspace (supersedes the globe welcome screen)
Deep-forest sidebar (five environments + real recent conversations), hero on the real Nigerian state-boundary map, three-column desktop / drawer-based tablet and mobile layouts, right panel (SI Tools, real Recent Activity, Nigeria at a Glance), discovery cards, light/dark theme, five distinct environments (Learn, Research, Explore, Trip, Create) over the nine existing activities. Backend, auth, uploads, conversations, AI routing unchanged. New: `app/si/{Hero,Composer,EnvPanel,RightPanel,DiscoveryCards,environments,useNow}`, `lib/si/{prompts,relative-time,glance}.ts`, `public/brand/nigeria-outline-{light,dark}.svg` (from `scripts/build-si-outline.ts`). Removed: `app/si/Welcome.tsx`, `public/brand/si-globe.webp`.

## 2026-11-27 — Brand identity rollout (official logo)
Favicon (.ico 16/32/48 + PNGs), Apple touch icon, Android/PWA icons (192, 512, maskable 512), header/footer/admin logo, 1200×630 social preview, Open Graph + Twitter card + canonical + JSON-LD, new web manifest. All derived from the supplied logo pixels (`public/brand/`). Shared metadata lives in `lib/seo.ts`. Removed the old placeholder "G" icons (`app/icon.tsx`, `app/apple-icon.tsx`, `public/favicon.svg`). Service-worker cache bumped to v4.

## 2026-11-27 — GeoNaija SI workspace upgrade
Persistent, independent conversations per activity (ChatGPT-style sidebar), Markdown/maths rendering, verified credited images, provider retry/fallback with real error reasons, exact trip budgets, honest source notes, image questions for vision models. Full audit, implementation, test report (what was and was **not** run) and deployment steps: **`docs/SI-WORKSPACE.md`**. New migration: `20261126000000_si_conversations` (additive). New optional env: `AI_MODEL_N_CAPABILITIES`.

## What was merged
The "source code archive" document described a different stack (Next 15, Supabase, Clerk webhooks, mock data, an updater that auto-committed at 2/3 approval with no evidence). The zip was treated as the source of truth. From the archive I kept the **ideas** and rebuilt them on the real stack: intent-routed agents, the 3-model updater (redesigned to your spec), referral tracking, PWA, GeoNaija Life, Clerk auth, RAG chunking. I did **not** copy: the 6-state `data/states.ts` (the DB has 37), the mock "live" news feed and hard-coded business list (fake data presented as real), Supabase client/profile table (Prisma replaces it), the sample-question CBT page (the DB-driven quiz already exists).

## Fixed in the existing app
1. `prisma/schema.prisma` was invalid (5 validation errors: `ContactMessage` and the curriculum models were nested inside `model Resource`) → repaired + migrated. `/learn` and the contact form depended on it.
2. `SiteNav` had no component (only `NAV_LINKS`); 5 pages imported a missing default export → rebuilt (typecheck failed before).
3. Sitemap listed `/explore` (404) and `/quiz` (redirect), omitted real pages, and used slugs the profile route can't resolve → fixed; robots now hides `/admin`, `/api`.
4. Google Analytics snippet defined `gtag` but never loaded `gtag.js` → uses `@next/third-parties`.
5. **Games were placeholders**: `/games/find-state` rendered the text "Find State Game" and `/games/puzzle` rendered "Puzzle coming soon" — the real `GameClient`/`PuzzleClient` existed but were not wired in (the working pages lived at `/puzzle` and `/quiz`, which are redirected away). Both pages now render the real games.
6. Added the **GeoNaija Life** game (`/games/life`): scenarios (farmer, entrepreneur, geologist, traveller) generated from the state database, exactly one correct state each; listed on `/games`.
7. Removed dead code: `app/quiz`, `app/puzzle` (redirected away), unused `Footer.tsx`, `NigeriaMapVisual.tsx`, `lib/slugify.ts`, stray junk file at repo root.

## Games & SI update (latest)
- **All four games verified in a real headless Chrome** (`npm run e2e:games`, 86 checks, passing against both `next build && next start` and `next dev`): Find the State (37 clickable states, correct/wrong clicks, lives, game over, replay, round timer expiry), Map Puzzle (hint when no piece chosen, wrong placement, all 37 placed → "Puzzle complete!", replay), State Quiz (10 questions, feedback, score, fresh set on replay), GeoNaija Life (10 rounds, one correct answer revealed, rank), plus the games hub, mobile 375px layout, home search → SI, and zero console/page errors.
- Fixed: both map games used OpenStreetMap tiles that **print state names on the map** (the answer was visible) and needed internet — removed; maps are now boundary-only and work offline.
- Fixed: puzzle gave no feedback when clicking the map before choosing a piece; quiz said "Federal Capital Territory State" and could offer a second valid answer in the resource question — quiz logic moved to tested code (`lib/games/quiz.ts`).
- Fixed: home hero search box did nothing and its button was disabled; it now sends your question to GeoNaija SI (`/si?q=…`). The hero's `getStats()` had no error handling, so any database problem showed a full-screen runtime error; it now degrades quietly.
- `lib/prisma.ts` now explains a missing `DATABASE_URL` in plain words instead of an opaque Prisma error.
- **AI → SI**: the intelligence layer is now **GeoNaija SI (System Intelligence)** everywhere users see it: `/si` (old `/ai` redirects), `/api/si/chat`, `/admin/si`, nav labels, messages. Code moved to `lib/si`. Kept as-is on purpose: `AI_MODEL_*` env var names and the `ai_requests` table (renaming needs a migration).

- **GeoNaija Life "Not enough state data" fix**: the page used to swallow database errors and print that message even when the real problem was a failed database connection. It now tells the truth in four cases — database unreachable / `DATABASE_URL` missing ("connection problem"), connected but no states ("run the seed"), fewer than 4 states, or healthy — and the game also works when states only have basic fields (adds capital and geopolitical-zone scenarios), so sparse data no longer blocks it. Verified against four real databases (healthy, sparse, empty, unreachable).

- **Database doctor** (`npm run db:doctor`): read-only; connects with a 15-second timeout (it cannot hang), prints the connection with the password hidden plus Supabase-specific hints, compares tables/columns/types/nullability/enums/keys/unique constraints/foreign keys with `schema.prisma`, checks `_prisma_migrations` checksums against the local files, and counts rows (an EMPTY `states` table is reported with the exact fix). `npm run db:seed` loads data without the Prisma CLI. Server start-up now prints a clear terminal message if tables are missing/empty/unreachable, and the state, states-list, quiz and Life pages show a plain notice instead of a crash.

- **Photos** (state banner + attraction/university cards): new `places` table and photo fields (`20261110000000_state_and_place_images`), `npm run db:migrate` (applies new migrations without the Prisma CLI, one transaction each, rolls back on error), `npm run images:fetch` (free-licence Wikimedia Commons proposals; non-commercial/no-derivatives/fair-use rejected; flags/maps/logos excluded), `npm run images:review` (list / approve / reject / set your own) and `/admin/images`. Only APPROVED photos are shown; every photo shows its credit + licence + source link. Every attraction/university is always listed, with or without a photo. The site keeps working (without photos) on a database that hasn't been migrated yet. **Not tested against the live Wikimedia API** (no internet access from my environment) — the lookup is tested against responses in the documented API shape and against real PostgreSQL with a fake Wikimedia; please try one state first.

- **Photo host fix**: Wikimedia returns thumbnails from `thumb.wikimedia.org` (with `utm_*` tracking parameters). That host is now allowed, tracking parameters are stripped when saving, remote photos (any https host) are now rendered as-is and never go through the Next image optimiser, so a stale `next.config.ts` can no longer crash a page; only /images files are optimised, and an image that fails to load falls back to the plain tile.

- **Governor portraits** (`20261112000000_governor_photos`): licence/source/status columns plus `governorPhotoFor` (the name the photo was approved for). Shown only when APPROVED *and* it still matches the current governor; strict name matching (≥2 name parts, "governor"/"Nigeria" context, free licence, ≥300 px); proposed photos are never shown until approved; the FCT head is labelled "Minister". Bug found and fixed while testing: the context-word check ignored "Nigeria".

## Admin content tools, News, banner cards (2026-11-23)
Merged from the "Expanded Admin Dashboard" implementation report. That report assumed tables that this project already has (`StateImage`, `GovernorProfile`, `TouristAttraction`, `EducationalInstitution`) and a `prisma` named import / `lib/images` upload store that do not match the real code, so those parts were **mapped onto the existing models instead of duplicated**: state banners and governor photos live on `State`, attractions and universities on `Place` (with its approval + credit/licence rules), and the existing `requireAdmin` + audit log guard every action.

**New database objects** — migration `20261123000000_news_media_branding` (guarded, safe to run twice, applied to a real PostgreSQL 16 and checked with `npm run db:doctor`: schema matches):
- `news_articles` (GeoNaija News), `media_items` (media library), `branding_config` (single row, id `main`).
- `states.governorParty`, `states.governorAssumedOffice`.
- `places`: `description, location, gpsCoords, operatingHours, admissionFee, institutionType, ownership, website, established, isPublished`.

**Admin** (`/admin`, admin role only): *States & governors* (banner + governor name/party/date/bio/portrait), *Attractions & schools* (details, photo, show/hide), *News* (create/edit/publish/unpublish/pin/breaking/delete), *Media library*, *Branding* (name, colours, logos, contact, social links). Actions are in `app/admin/actions.ts`; all input is validated in `lib/content.ts` (https or `/images/…` only, credit + licence required with a photo, GPS/year/colour formats). Photos saved by an admin go live at once; the governor portrait stays tied to the governor's name.

**Public**: `/news` (breaking banner, pinned first, category + state filters) and `/news/[slug]` (drafts return 404); sitemap and nav include News. `/states` cards now show the approved banner behind a dark gradient with the photo credit (states without a photo keep the plain card). State pages show governor party / office date and place details, and hide places an admin unpublished.

**Safe on an un-migrated database**: news and banners fail soft (empty list / plain cards); state pages fall back to the old no-photo view until `npm run db:migrate` is run.

**Run once after deploying**: `npm run db:migrate` (or `npx prisma migrate deploy`).

**Not done / be aware**
- **No file upload.** The report mentioned uploads, but the project has no storage (Vercel's disk is read-only). The media library and all forms take an image *address* (https, or a file you commit under `public/images/`). Real uploads need Supabase Storage / Vercel Blob — say if you want it.
- Branding values are saved but the public theme still reads `app/globals.css`; they are not wired into the site yet.
- (Universities/Schools sections, Content Verification queue and user-access screen were added afterwards: see the next section.)
- Admin pages were typechecked, linted and built, and their data paths run against real PostgreSQL, but not clicked through signed in as admin (needs Clerk keys).
- Tests: `tests/content.test.ts` (9 new); full suite 107/107.

## Universities, Schools, Verification queue, Users & access (2026-11-23)
No database changes (no new migration).
- **/admin/universities and /admin/schools**: list every institution (filter by state), add a missing one, and jump to the existing editor for details, photo and show/hide. Schools are places of type *School*; universities, polytechnics and colleges of education are the rest. Institutions and attractions added in admin now appear on the public state page after the ones in the state record (before, only recorded names were listed).
- **/admin/verification**: one queue for what needs a human decision: pending photos (state, governor, place) with Approve/Reject; governor portraits that no longer match the current governor (fix or remove); news drafts (Verify & publish); a link to the data-update reviews; plus optional "worth improving" lists (published places without description or photo credit/licence, published news without source/summary/image credit). Rules live in `lib/verification.ts`.
- **/admin/users**: role counts, search by name/email, change a person's role (Student, Teacher, Researcher, Institution, Admin). You cannot remove your own admin access and the last admin cannot be demoted (`lib/access.ts`); every change is audit-logged. People appear after their first sign-in.
- Tests: 5 more in `tests/access.test.ts`; full suite 112/112. Typecheck, lint and build clean; queries run against real PostgreSQL; the admin pages themselves were not clicked through signed in.

## Separate admin address + user login (2026-11-24)
No database changes.
- **Admin on its own address.** Set `ADMIN_HOST` (e.g. `admin.geonaija.com`). The proxy (`proxy.ts`, rules in `lib/admin-host.ts`) then serves only `/admin`, `/sign-in`, cron and icons on that address and sends everything else to the public site; `/admin` on the public address redirects to the admin address; the admin address is `noindex` (robots.txt). Same app, same database, so admin edits show on the live site (admin actions revalidate the public pages). Admin sign-in hides "Sign up". Unset `ADMIN_HOST` and nothing changes (local development keeps `/admin`). Authorisation is unchanged: every admin page/action still calls `requireAdmin()`, so the address split is convenience and hygiene, not the security boundary.
- **User login enabled.** The navbar (desktop and mobile) now shows *Sign in* / *Sign up* when signed out and Clerk's account menu (with sign-out) when signed in; the permanently disabled mobile button is gone. New users get the Student role automatically on first sign-in. Needs the Clerk keys (see below).
- **Setup in production**
  1. Vercel → Domains: add `admin.geonaija.com` to the same project.
  2. Vercel env: `ADMIN_HOST=admin.geonaija.com`, `NEXT_PUBLIC_SITE_URL=https://geonaija.com`, the Clerk keys (`NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, and `NEXT_PUBLIC_CLERK_SIGN_IN_URL=/sign-in`, `NEXT_PUBLIC_CLERK_SIGN_UP_URL=/sign-up`), `ADMIN_EMAILS=you@example.com`. Redeploy (the navbar reads the public Clerk key at build time).
  3. Clerk: use a **production** instance whose domain is `geonaija.com`; its session cookie is shared with `admin.geonaija.com`, so signing in once works on both. Add the admin address to Clerk's allowed origins/redirect URLs if Clerk asks.
  4. Sign in with an `ADMIN_EMAILS` address (verified email) at `https://admin.geonaija.com`.
  - Local test: `ADMIN_HOST=admin.localhost:3000`, open `http://admin.localhost:3000`.
- Tests: `tests/admin-host.test.ts` (6); full suite 118/118. The routing was also checked on a live dev server (public vs admin host, redirects, robots). Not tested: a real Clerk sign-in, which needs your keys.

## Per-slot AI keys (2026-11-24)
- `AI_MODEL_N_API_KEY` is now read (`lib/si/config.ts` `keyForModel`, used by `lib/si/providers.ts`). A slot can run with only its own key; the provider-wide `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY` still work and are used when a slot has none. Existing setups are unaffected. Test added (full SI suite passes).
- `.env.example` documents the format. **No real keys are in this zip**; keep your `.env` on your machine / in Vercel settings.
- `GEONAIJA_AI_ACCESS_KEY` is not read by any code. `UPDATE_CRON_SECRET` and `DIRECT_URL` are supported.

## Providers (Groq, OpenRouter, any OpenAI-compatible), uploads, live branding (2026-11-24)
- **More AI providers, same engine.** `lib/si` now accepts `groq`, `openrouter` and `openai-compatible` besides `openai`, `anthropic`, `google`. Groq/OpenRouter only need `AI_MODEL_N_PROVIDER`, `AI_MODEL_N_NAME` and a key (`AI_MODEL_N_API_KEY`, or `GROQ_API_KEY` / `OPENROUTER_API_KEY`); any other OpenAI-compatible service needs `AI_MODEL_N_BASE_URL` too. They share one adapter (`@ai-sdk/openai-compatible`, pinned to 3.0.84 so it matches the AI SDK already in the project). Router, orchestrator, agents, verification and the update engine are untouched. Old settings keep working; database rows with old provider names stay valid. To move to Gemini + Groq + OpenRouter you now only change `.env`.
- **Embeddings no longer need OpenAI.** `EMBEDDING_PROVIDER` = `openai` | `google` | `none` (empty = OpenAI if it has a key, else Google, else keyword search). Google uses `gemini-embedding-001` at 768 dimensions. Vectors of different sizes are never mixed, so older documents keep working with keyword search until they are uploaded again.
- **Real image uploads** (Admin → Media library). Files go to Supabase Storage; set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (server only). The public bucket `geonaija-media` is created on first upload. JPG/PNG/WebP up to 4 MB, checked by content not file name; deleting a library item also deletes the stored file. Copy the file's URL into the State, Place, News or Branding forms. (This replaces the earlier "no file upload" note.)
- **Branding is live.** Saved site name, description and the two colours now apply to the whole public site (primary green and gold accent follow your choice; some fixed-colour elements, e.g. the home-page header, keep their design).
- Tests: 129 pass (new: provider presets/endpoints, per-provider model building, storage, embeddings choice, brand CSS safety). Typecheck, lint, build clean; branding verified on a running build.
- **Needs your keys to verify (not testable here):** real calls to Groq/OpenRouter/Gemini, a real Supabase upload, and a Clerk sign-in. Check model names in each provider's console.

## Safety note
The engine integration tests truncate tables. They now refuse to run unless the database name contains `test` (or `ALLOW_DESTRUCTIVE_TESTS=1`), so `npm test` cannot wipe a real database.

## Files
**Deleted:** the five above. **Modified:** `prisma/schema.prisma`, `package.json`, `package-lock.json`, `app/layout.tsx`, `app/sitemap.ts`, `app/robots.ts`, `Navbar.tsx`, `MobileBottomNav.tsx`, `SiteNav.tsx`, `TopicListClient.tsx`, `generated/prisma/*` (regenerated).
**Created (≈90):** `lib/ai/*`, `lib/rag/*`, `lib/updater/*`, `lib/education/*`, `lib/projects/*`, `lib/travel/*`, `lib/data/*`, `lib/auth`, `lib/security/*`, `app/ai/*`, `app/admin/*`, `app/api/*`, `app/life`, `app/sign-in`, `app/sign-up`, `app/offline`, `app/manifest.ts`, `proxy.ts`, `public/sw.js`, `scripts/*`, `benchmarks/*`, `tests/*`, `docs/ARCHITECTURE.md`, `vercel.json`, `.env.example`, 2 migrations.

## Database / migrations
`20261104000000_add_contact_and_curriculum` (guarded, idempotent) and `20261104000100_platform_foundation` (20 tables). Generated from the schema and **applied successfully to an empty PostgreSQL 16**, plus the idempotent re-run. I could not use `prisma migrate diff` here (engine download blocked) — run `npx prisma migrate dev` once on your machine to confirm there is no drift.

## Env vars
`DATABASE_URL`, `AI_MODEL_{1,2,3}_{PROVIDER,NAME}` (+ optional pricing), `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` / `GOOGLE_GENERATIVE_AI_API_KEY`, `EMBEDDING_MODEL` (opt.), `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY`, `ADMIN_EMAILS`, `UPDATE_INTERVAL_MONTHS=6`, `CRON_SECRET`, `NEXT_PUBLIC_GA_ID` (opt.).

## Dependencies added
`ai`, `@ai-sdk/{openai,anthropic,google}`, `zod`, `@clerk/nextjs`, `pptxgenjs`, `docx`, `pdf-lib`, `mammoth`, `unpdf`, `papaparse`; dev: `jszip`, `@types/papaparse`.

## Testing performed (sandbox)
- `tsc --noEmit` clean · `eslint` clean · `next build` succeeds (41 routes; Google Fonts mocked because the sandbox is offline).
- **75/75 tests pass**, including 15 end-to-end engine tests against real PostgreSQL.
- Smoke-tested the built server: public pages 200, `/admin` redirects when signed out, cron 401 without/with wrong secret and 200 with it, AI 503 when unconfigured (no crash), study-plan/travel-budget/referral APIs, real PPTX/PDF downloads.

## Not tested / not done — please read
- **No real AI provider was called** (no API keys here). Provider adapters, prompt quality, and verifier behaviour with real models are untested; only fakes were used. Model IDs are intentionally not hard-coded: set them yourself.
- **Clerk was not exercised** (needs keys). The auth-off path is tested; sign-in, role bootstrap, and admin pages with a real session are untested.
- **Benchmarks (spec §52) are a starter harness, not results.** No accuracy / hallucination numbers exist yet. Not covered: citation accuracy, retrieval recall, teaching quality, live-data accuracy.
- **Not built:** Research Workspace UI (literature matrix, notes, comparison of many papers), PPTX/XLSX upload, scanned-PDF OCR, live web search for travel (itineraries carry an "estimates" notice), maps integration, streaming responses, teacher/institution dashboards (roles exist, UI doesn't), content CREATE→REVIEW→PUBLISH workflow for questions, feature flags, pgvector, Redis rate-limiting, AI response caching.
- Approved sources are seeded **inactive** with generic homepage URLs; they need real, specific official pages before the engine can extract anything. Until a human activates sources the update engine does nothing.
- I would not call this production-ready until the above are done and a dry run has been reviewed on real data.

## Known limitations
In-memory rate limiter (per instance) · embeddings ranked in app (fine to ~thousands of chunks) · extraction reads the first ~24k characters of a source · MEDIUM-risk data never auto-applies by design.

## Suggested next phases
1. Add API keys, run `npm run benchmark`, and tune routing/prompts. 2. Activate 1–2 real sources and review a dry run. 3. Research Workspace + literature matrix. 4. Live search tool for travel. 5. pgvector + Redis. 6. Teacher/institution roles.
