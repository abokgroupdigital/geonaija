# GeoNaija SI corrective update

## Changes made

- Removed the Atlas/States/Resources/Compare/Games/News website-link strip from the SI sidebar. The sidebar now reserves its bottom section for the user profile and keeps the Recent Conversations search and list in their own flex region.
- Added explicit shrink/overflow boundaries to the sidebar's brand, workspace, recent-conversation and profile sections to prevent the footer from colliding with conversation search/history.
- Updated the SI composer textarea to grow with typed/pasted content up to its configured maximum height, reducing the cramped single-line/visible-scrollbar behaviour in the hero composer.
- Improved chat API configuration diagnostics. Missing model configuration and invalid provider configuration now return actionable, safe messages and stable error codes instead of an ambiguous generic failure.
- Added a guarded error boundary around orchestration in the chat API route. Unexpected server-side failures are logged server-side and return a safe JSON error response.
- Improved the browser-side fallback message for non-JSON/HTTP failures (rate limits, service unavailable and server errors).
- Corrected wording in the AI-provider failure message.

## Verification performed

- TypeScript/TSX syntax transpilation: 254 source files checked; zero syntax diagnostics.
- Confirmed the old `SITE_LINKS` footer implementation is absent from `app/si/Sidebar.tsx`.

## Verification blocked by environment

A complete application build and automated test suite could not be run in this environment because the ZIP did not include installed dependencies and package installation could not complete: requests to the npm registry failed with `EAI_AGAIN` (DNS/network unavailable). Consequently `npm test`, full TypeScript type-checking, ESLint and `next build` are **not certified as passing** here.

## Runtime configuration still required

GeoNaija SI cannot generate live AI answers unless the deployment/local `.env` contains at least one configured model name and matching API key. Use `.env.example` as the template. No API keys, database credentials or private environment files were included or invented in this archive. The admin-only diagnostics endpoint is `/api/si/health`; `/api/si/health?ping=1` performs a small live model check for an authenticated administrator.

## Follow-up: empty state picker and silent SI

- `lib/si/glance.ts`: the state list and the tourism photo were fetched in one `Promise.all`; if the photo query failed (e.g. a database not yet migrated for place images) the whole result was discarded and Plan a trip / Explore showed "Choose a state…" with no options. Queries are now independent and the list falls back to the built-in 36 states + FCT if the database cannot supply it.
- `app/api/si/chat/route.ts`: owner lookup, conversation lookup and the conversation count ran outside any error handler, so a database problem produced an unreadable HTTP 500 and no answer. Storage failures now degrade to answering without saving (the UI shows "could not be saved").
- `.env.example`: providers now default to google / groq / openrouter, with a warning to always set `AI_MODEL_N_PROVIDER` explicitly (blank defaults to openai / anthropic / google, which rejects Gemini/Groq/OpenRouter keys).

Verified: `tsc --noEmit` clean; 66 SI tests pass; provider adapter tested end to end against a mock OpenAI-compatible server. Not verified: a live call to Gemini/Groq/OpenRouter (no keys here).

## Follow-up 2: generic trip plans and database-only answers

Cause of the Adamawa output: the Travel prompt forbade naming any attraction, hotel, airport or travel time unless it was in the GeoNaija database (Adamawa had no record), the Knowledge prompt said to answer from the database first, nothing searched outside it, and the model leaked internal labels ("[TOOL RESULT]", "GEONAIJA database").

- New `lib/si/search.ts`: external source search. Keyless Wikipedia + Wikivoyage by default; automatically upgrades to Tavily, Brave or Serper when a key is set; `SI_WEB_SEARCH=off` disables. Fixed endpoints only, 6 s timeout, capped text, https-only links, never throws.
- `lib/rag/retrieval.ts`: trips are searched by destination (attractions + travel guide); other tasks (knowledge, general, research, tutoring, exam prep, project design) search the question. Greetings are skipped.
- Prompts rewritten: SI may use database + external sources + its own knowledge; the Travel agent must name real places for every slot, group days by area, use realistic transport (flight vs a day-long road trip) with honest day timing, name hotels/restaurants only when a source does, and never reveal internal labels or say "not in the database". Source text is treated as data, not instructions.
- Sources list under each answer now links to the external pages.
- Tests: `tests/si-search.test.ts` (provider choice, keyless mode, Tavily, failure handling, destination queries, prompt guards). Full suite: 185 pass, 0 fail, 22 skipped (need a live database or browser).

Not verified here: live calls to Wikipedia, Tavily, Brave, Serper or any AI model (no network access to them or keys in this environment).

## Follow-up 3: unintelligent-sounding project answer

Screenshot case: "Help me write a project proposal. Ask me for my topic and level…"

- The reply was prefixed "I could not independently confirm this answer" because project planning was routed through the verifier, which cannot mark a clarifying question "correct". Project design is no longer verified, and a short reply that is mostly questions is never verified. STEM, data and research answers are still verified.
- An unrelated Wikipedia article was attached ("Based on external sources") because the whole request was used as the search query. Search now needs a real subject (a request about the task itself has none), and results that never mention it are dropped.
- Project Designer and the shared rules rewritten: do the work when a topic is given (problem statement, objectives, methodology, timeline table fitted to the level); otherwise ask at most three short questions with example topics; no "Step 1" scaffolding, no closing menu of offers.
- `/api/si/health` (admin) now also reports whether the conversation tables are reachable and which search provider is active. "This answer could not be saved to your history" means the database or the 20261126000000_si_conversations migration is missing: run `npm run db:migrate`.

## Follow-up 4: auto-updater audit

Ran the updater's 26 unit tests and the 22 database-backed engine/photo tests against a real PostgreSQL 16 (all migrations applied cleanly, 30 tables), with fake AI models and a fake web server. All passed.
Defect found and fixed: if the AI providers were rate-limited/down or the source registry was empty when the scheduled run fired, the cycle was stored as COMPLETED and the next attempt was deferred by `UPDATE_INTERVAL_MONTHS` (6 months). Now FAILED with a reason, retried at the next weekly cron check (`lib/updater/engine.ts`; two new integration tests).
Not verifiable here: your production database (are any sources active?), `CRON_SECRET` in Vercel, Vercel plan/duration limits, and real AI/web calls.

## Follow-up 5: SI teaching engine

Implemented and tested (277 tests, 0 failed, 0 skipped, against a real PostgreSQL 16): see `docs/TEACHING-ENGINE.md`.
Not verified here: answer quality from real AI models (no keys); `next build` (the sandbox cannot download Google Fonts, which `app/layout.tsx` needs); the UI in a real browser (covered by server-render tests only). Run `npm run teaching:eval` with your models and read the transcripts.
