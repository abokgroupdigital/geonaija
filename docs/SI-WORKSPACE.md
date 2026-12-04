# GeoNaija SI — workspace upgrade: audit, implementation, tests, deployment

Date: 27 Nov 2026. Scope: GeoNaija SI (`lib/si`, `app/si`, `app/api/si`) and what it needs. The atlas, state pages, admin, news, games, updater and auth were not changed (see "Other files touched").

---------------------------------------------------------------------------------------------------

## 1. Audit of the uploaded project (before changes)

**Stack:** Next.js 16.3 (App Router, Turbopack), React 19.2, Prisma 7.9 + PostgreSQL (Supabase), Vercel AI SDK 7 (`ai`, `@ai-sdk/{openai,anthropic,google,openai-compatible}`), Clerk (optional), Tailwind 4. 348 files; the ZIP was intact. Baseline: `tsc` clean, `eslint` clean, 129 tests (107 pass, 22 skipped DB-dependent, 0 fail).

**Existing SI:** deterministic classifier → 8 agents → `AIRouter` (ordered fallback across `AI_MODEL_1..3`) → optional second-model verification → `ai_requests` usage log. One flat chat window; history kept in React state only; plain-text rendering (`whitespace-pre-wrap`), which is why `**bold**` and table pipes showed raw.

**Findings**

| # | Finding | Evidence |
|---|---|---|
| 1 | **Why "GeoNaija SI is temporarily unavailable" appeared.** The router tried each model *once*; any failure (429, 503, timeout) moved on or ended the request. With one usable model — or all busy at once — a single transient error produced that sentence, and the next request worked. The cause was then thrown away: the orchestrator logged only "All configured AI models failed." and discarded the per-model reasons. | `lib/si/router.ts`, `orchestrator.ts` (old catch block) |
| 2 | Likely contributing: travel got `maxOutputTokens: 1000` (4-day itinerary + expense table truncated mid-answer → "incomplete expense formatting"); per-attempt timeout 45 s × 3 models could outlive the route's `maxDuration = 60`, giving the browser a non-JSON gateway error. | old `providers.ts` / `orchestrator.ts` |
| 3 | Travel prompt allowed the model to name airports/hotels/roads and compute its own budget; no code-side arithmetic for the daily table. | `agents/definitions.ts` |
| 4 | No conversation persistence; switching activity kept one mixed thread; the 9 tiles only set a mode. | `SiWorkspace.tsx` |
| 5 | No markdown rendering; no images; no image upload. | `SiWorkspace.tsx` |
| 6 | Model may append an invented "References" list; nothing stated which facts came from the DB vs general knowledge. | prompts only |
| 7 | Rate limit and ownership: `/api/si/chat` was stateless, so nothing to isolate; documents were already owner-scoped (good). | `lib/rag/retrieval.ts` |
| 8 | Reuse: `Profile` (Clerk) exists; no conversation table existed (`ai_requests` is a usage log without text). | `schema.prisma` |

**Honest limit of finding 1:** I had no provider keys and no access to your Vercel logs, so I could not observe the real provider error from your deployment. The above is what the code *can* produce and what the failure pattern (travel failed, geography worked moments later) is consistent with. The fix addresses every mechanism found, and — importantly — the real reason is now logged and shown so a repeat is diagnosable in seconds (`/api/si/health?ping=1`, server log line `[GeoNaija SI] generation failed … slot1:rate_limit:…`).

---------------------------------------------------------------------------------------------------

## 2. What was implemented

### Provider layer (Phase 3, 4)
- `lib/si/errors.ts` — classifies failures (rate_limit, timeout, overloaded, network, auth, model_not_found, too_large, bad_request); `redact()` strips keys/bearer tokens/`?key=` from anything logged. User sees *why* ("rate limit reached", "configuration problem") while the phrase "temporarily unavailable" is kept.
- `lib/si/router.ts` — pass 1: each model once, in preference order; pass 2 (only if time remains): re-try only models whose error looked transient; auth / unknown-model / oversized errors are never retried → max 2 attempts per model, no loops. One **50 s total time budget** (< route `maxDuration` 60) with per-attempt timeouts shrunk to what is left. Original prompt, history and context are re-sent unchanged to each fallback.
- `lib/si/config.ts` — env names unchanged (`AI_MODEL_N_PROVIDER/NAME/API_KEY`). New optional `AI_MODEL_N_CAPABILITIES` (fast, reasoning, math, code, research, vision, structured). **Nothing is assumed from a model name**; only Gemini is defaulted to `vision` (documented provider fact). Tasks declare what they want (math → math, research → research, travel → structured+reasoning, image question → vision); declared models go first, everything else stays as fallback. `validateModelConfigs()` reports wrong provider names, missing keys, OpenRouter names without `vendor/`, whitespace, single-provider setups — never returning a key.
- `GET /api/si/health` (admin only, 404 otherwise): config issues; `?ping=1` sends one tiny real request per model and reports ok/latency/kind.
- Output budgets per task (travel 3500, research/project 3000, STEM/data/exam 2200, …).

### Conversations (Phase 5)
- **DB (additive migration `20261126000000_si_conversations`)**: `si_conversations(id, ownerKey, activity, title, createdAt, updatedAt)` and `si_messages(id, conversationId→cascade, role, content, blocks jsonb, createdAt)`. No existing table touched. Existing `ai_requests` is kept as the usage log (reuse, no duplicate).
- **Ownership**: `ownerKey = "u:<Profile.id>"` for signed-in users (existing Clerk auth) or `"a:<192-bit random>"` in an httpOnly, SameSite=Lax, 1-year cookie for visitors, because accounts may be disabled. No account system was invented. When someone signs in, this browser's anonymous conversations move to their account. **Every query filters by `ownerKey`**; "not yours" and "does not exist" both return 404.
- **Isolation**: a conversation's activity and history come from the database for that conversation only; the client cannot change them. Failed answers are never saved, so error text can't become context.
- **API**: `GET/POST /api/si/conversations`, `GET/PATCH/DELETE /api/si/conversations/[id]`; `/api/si/chat` accepts `conversationId` (continue) or `activity` (start; created lazily on the first answer so no empty chats), and still works statelessly for the old payload (`mode`, `history`).
- **Titles**: deterministic (no model call): "Plan a four-day trip around Taraba State…" → "Four-Day Taraba Trip". Rename supported.
- **Limits**: 300 conversations / owner, 400 messages / conversation; chat 20/min signed-in, 8/min anonymous (existing in-memory limiter — see "Known limitations").
- **UI** (`app/si/`): sidebar (New Conversation, 9 activities, Recent conversations with search / rename / delete-with-confirm), collapsible on desktop, drawer on mobile (Esc closes). Clicking an activity opens a **new** conversation of that kind; the previous one stays saved and reopens from history with messages, images, sources, activity. Last-open conversation restored on refresh via `?c=` / localStorage (the id only; the server still checks ownership).

### Presentation (Phase 6, 11)
- `react-markdown` + `remark-gfm` + `remark-math` + `rehype-sanitize` + `rehype-katex` (+ `katex`). Headings, bold/italic, lists, tables (scroll inside their own container on phones), blockquotes, code blocks, links (http/https/mailto only, `rel="noopener noreferrer nofollow"`, new tab), LaTeX maths, one-line `$$…$$` normalised to display equations. Raw HTML dropped; **Markdown images are not rendered at all** — pictures appear only through verified image blocks.
- `lib/si/blocks.ts`: typed structured response (`images`, `sources`, `notes`, `task`, `status`, `attachments`). Generation (server) and presentation (client) are separated; `answer` stays plain Markdown for older callers; stored blocks are re-validated on read (`sanitizeBlocks`).

### Visual intelligence (Phase 7)
- Source order: (1) **approved GeoNaija library** (State banners, attraction photos that an admin APPROVED, with credit/licence/source), (2) **live Wikimedia Commons** search. Evaluated: Wikimedia Commons — no key, free, licence metadata in the API → chosen. Unsplash and Pexels were not integrated: both need a registered key and have small free request quotas and attribution rules; as far as I know their free limits are roughly 50 requests/hour (Unsplash demo tier) and about 200/hour (Pexels) — **verify current terms before relying on them**.
- Rules enforced in code (`lib/si/images.ts`, tested): no invented URLs; only CC0 / CC BY / CC BY-SA / public domain; on-topic by title+description words (single-word topics must match exactly, longer need ⅔); flags/logos/portraits excluded; image URL must answer a HEAD request with an `image/*` type; credit + licence + source page always shown; caption describes the *file*, not more than the source claims; empty results are not cached; any failure ⇒ no image (never a substitute).
- Skipped where useless: simple fact questions, arithmetic, data analysis, presentation and project activities.
- UI: lazy-loaded figures, skeleton while loading, broken-image removal, captions + credit + licence + source link, alt text, enlarge-in-dialog.
- **Image questions**: attach button (PNG/JPEG/WebP; shrunk to ≤1600 px in the browser; server verifies magic bytes and a 4 MB limit). Sent only to models that declare `vision` (Gemini by default); if none exists the request is refused with a clear message and the button is hidden. Pixels are not stored — only the file name appears in history.

### Travel (Phase 8)
- Request numbers are parsed by code (`lib/travel/parse.ts`: "four-day", "3 nights", ₦300,000 / N250k / ₦1.5m, travellers). `buildTripBudget` produces a day-by-day table in naira (inter-city transport, accommodation, meals, local transport, entrance fees, activities, emergency allowance) where **every row, column and the grand total sum exactly to the budget** (property-tested over 8 durations × 4 budgets × 3 styles). It is appended by code and labelled *planning allocation, not a quote*; follow-ups ("make day 2 cheaper") reuse the budget from earlier in the same conversation.
- Prompt: fixed section structure; attractions only from the GeoNaija DB or marked "(general knowledge — verify)"; **no** specific airports, flights, hotels, restaurants, operators, road conditions, opening hours or distances unless supplied; prices always estimates; no safety claims without live data (tells the traveller to check official advisories). The model is told not to write its own budget table.
- The legacy `/api/travel/plan` endpoint is unchanged in output (it opts out of the new table so two different budgets are never shown).

### Knowledge honesty (Phase 9–10)
- A "source basis" note is written **by code** from what was actually retrieved: DB records used / none matched ("general AI knowledge, not independently verified"). No external-verification claim is ever made (no live web source is integrated).
- Any trailing "References/Sources" section from the model is replaced by a plain statement unless a user document or external source was supplied.
- Tutor prompt adapts to JSS/SSS/university wording, defines every variable, uses LaTeX, and must not state curriculum requirements unless a curriculum DB block provides them.

---------------------------------------------------------------------------------------------------

## 3. Test report (what was run, and what was not)

| Brief test | How it was run | Result |
|---|---|---|
| A General conversation | e2e over HTTP, real Postgres, mock provider | **Pass** (flow, fallback, persistence). *Answer correctness not tested — mock model.* |
| B Geography | prompt/retrieval path only | Retrieval + provenance **pass** (Taraba matched in seeded DB); *answer quality requires a real model — not tested* |
| C Travel (Taraba ₦300,000, 4 days) | e2e + unit | **Pass**: title "Four-Day Taraba Trip", budget table sums to ₦300,000, invented reference stripped, max tokens 3500. *Itinerary quality requires a real model — not tested* |
| D Education / E Maths | unit (LaTeX → KaTeX render) + prompt | Rendering **pass**; *explanation quality needs a real model — not tested* |
| F Research | unit (reference stripping, provenance) | Honesty rules **pass**; *content not tested* |
| G Conversation isolation | unit (in-memory store) + e2e (real Postgres) | **Pass**, including at model level (the maths follow-up prompt contained no Taraba text) |
| H Persistence | e2e: new requests with same cookie | **Pass** (server side). *Real browser refresh not tested — no browser available.* |
| I Provider fallback | e2e: slot 1 returns 401 → slot 2 answers (`FALLBACK_OK`); transient 429 on the only model → retried → answer | **Pass** |
| J Markdown | unit via SSR of the same plugin chain | **Pass**: headings, bold, lists, tables, quotes, code, KaTeX display+inline; `<script>`, `onerror`, `javascript:`, iframes and tracking images neutralised |
| K Images (Mambilla) | unit with Commons-shaped fixtures | Selection/licence/relevance/attribution **pass**. **Not tested against live Wikimedia** (no internet from the build sandbox). |
| L Mobile | — | **Not tested** (no browser). Implemented: drawer sidebar, scroll-contained tables, safe sizes. |
| M Security | e2e: other browser / forged cookie get 404 on list, read, rename, delete, chat; fake image bytes rejected; no key in page HTML; failed auth never leaks the key; `/api/si/health` hidden from non-admins | **Pass** |

Other evidence: `tsc --noEmit` clean; `eslint` clean; `npm test` **170 tests, 148 pass, 22 skipped (pre-existing DB-gated), 0 fail** (41 new SI tests); all 8 migrations apply to a clean PostgreSQL 16; `db:doctor` reports schema = `schema.prisma` (30 tables); seed loads 37 states; `next build` compiles, type-checks and prerenders all 31 pages against that database.

**Build note:** the sandbox cannot reach Google Fonts, so I built with the two `next/font/google` calls stubbed *temporarily* and restored `app/layout.tsx` byte-for-byte. On Vercel the normal build runs unchanged.

**Not executed anywhere:** live Gemini / Groq / OpenRouter calls (no keys); live Commons; any real browser (visual layout, drawer, lightbox, KaTeX CSS, upload in the browser); Clerk-signed-in flows (anonymous → account claim is unit-tested only); Vercel deployment.

---------------------------------------------------------------------------------------------------

## 4. Deployment

1. Copy `.env.example` → `.env`, fill your existing values. **No variable was renamed.** Optional new: `AI_MODEL_N_CAPABILITIES` (e.g. `fast,vision` on the Gemini slot, `reasoning,math` on a second slot). Strongly recommended: two slots on different providers.
2. `npm ci`
3. Database: `npm run db:migrate` (applies only the new `20261126000000_si_conversations`; additive, one transaction) — or `prisma migrate deploy`.
4. `npx prisma generate` runs inside `npm run build`.
5. Deploy. Then, signed in as admin, open `/api/si/health?ping=1`: every slot should say `ok:true`. A `kind` of `auth` / `model_not_found` / `rate_limit` tells you exactly what was wrong with the earlier "temporarily unavailable".
6. Try: Plan a Trip → "Plan a four-day trip around Taraba State with a budget of ₦300,000", then click Learn, then reopen the trip from Recent conversations.

**Rollback:** the code change is self-contained; the two new tables can be left in place or dropped (`DROP TABLE si_messages, si_conversations;`) without affecting anything else.

---------------------------------------------------------------------------------------------------

## 5. Known limitations / decisions for you

- **Anonymous history is per-browser.** Clearing cookies loses it; signing in (if Clerk is enabled) moves it to the account. Without Clerk there is no cross-device history.
- **Rate limiting is in-memory per server instance** (pre-existing design). On Vercel it is best-effort; use a shared store (Upstash) for hard limits.
- **No live web search or security feed** is integrated, so safety information is deliberately generic and "external verification" is never claimed. Adding a search provider would be the next step for Phase 8D/9.
- The percentage split in the budget table is a **planning heuristic**, not market data. Real prices are never invented; users are told to confirm fares/rooms/fees.
- Image search is only as good as Commons coverage; many Nigerian places will have no suitable free image — then none is shown.
- Task-based model selection only differentiates models you declare capabilities for; otherwise the existing per-agent slot order applies.
- Vision uses the SDK's image input; verify once with your Gemini key before announcing the feature.
- The admin SI dashboard (`/admin/si`) was not extended to show the new health data; use the JSON endpoint.

## 6. Other files touched (outside SI)
`prisma/schema.prisma` + new migration (additive); `generated/prisma/*` (regenerated client); `package.json` / `package-lock.json` (+react-markdown, remark-gfm, remark-math, rehype-sanitize, rehype-katex, katex); `app/api/travel/plan/route.ts` (one line: opt out of the new table); `tests/db-doctor.test.ts` (model count 28 → 30); `.env.example` (comments only).
