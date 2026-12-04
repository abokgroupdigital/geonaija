# GeoNaija — Architecture & Operations

> **Naming:** the platform's intelligence layer is called **GeoNaija SI (System Intelligence)**. Code lives in `lib/si`, the UI at `/si`, the API at `/api/si/chat`. Environment variables keep the `AI_MODEL_*` names (they configure the underlying language models), and the database table `ai_requests` keeps its name to avoid a rename migration.

## 1. Overview

```
Browser ──> Next.js (App Router) ──> /api/* + server components
                                        │
        ┌───────────────────────────────┼─────────────────────────────┐
   SI (System Intelligence) Engine         Data Update Engine            Admin (RBAC)
   lib/ai, lib/rag                lib/updater                   app/admin
        │                               │
   classifier → orchestrator       sources → collector → change detection
   → router (fallback) → agents    → extraction (verbatim evidence) → 3 verifiers
   → verification → answer         → deterministic consensus → human review
        │                          → transaction: live value + DataVersion
   knowledge: GeoNaija DB · user documents · tools (calculator, stats)
```
Both engines share Prisma/Postgres, auth and the audit log, and are otherwise independent.

## 2. SI engine (`lib/ai`)
- **Provider abstraction** (`types.ts`, `providers.ts`): `AIProvider` adapters for OpenAI, Anthropic, Google and OpenAI-compatible endpoints (Groq, OpenRouter, any `AI_MODEL_N_BASE_URL`) via the Vercel AI SDK. Nothing else imports a provider SDK; no keys reach the client.
- **Three model slots** (`config.ts`): `AI_MODEL_{1,2,3}_{PROVIDER,NAME}`. A slot is used only if its provider key exists.
- **Router** (`router.ts`): `generate(req, preferredSlots)` tries preferred slots first, then falls back to the rest; reports `usedFallback`, tokens, latency, estimated cost. `generateOnSlot` never falls back (used for independent verification).
- **Classifier** (`classifier.ts`): deterministic, no model call. Emits task, agent, complexity, whether retrieval / tools / verification are needed.
- **Orchestrator** (`orchestrator.ts`): classify → retrieve → run deterministic tools → generate → (verify only when costly) → disclaimers → log to `ai_requests`.
- **Agents** (`agents/definitions.ts`): Tutor, STEM, Research, Project Designer, Verification, Travel, GeoNaija Knowledge, Presentation Coach. Each is a system prompt + preferred model slots. All share rules: label sources, never invent citations, trust tool results, no grade promises.
- **Verification** (`verify.ts`): a *different* model critiques the answer with strict JSON. CORRECT raises confidence; INCORRECT triggers one regeneration; anything still unconfirmed is returned as **UNCERTAIN** with a visible warning. Invalid verifier output is never treated as approval.
- **Cost control**: verification only for complex STEM / research / data / project tasks; simple questions use one model.
- **Deterministic tools** (`tools/`): safe recursive-descent calculator (no `eval`), descriptive stats, Pearson, regression, Welch t-test (checked against SciPy). Arithmetic found in a prompt is computed by code and injected as `[TOOL RESULT]`.

### Knowledge / RAG (`lib/rag`)
Sources are labelled `USER DOCUMENT`, `GEONAIJA DATABASE`, `EXTERNAL SOURCE`, `MODEL KNOWLEDGE` in the prompt. Retrieval: state records (by name mention), curriculum topics, and the **owner's own** document chunks (ownership enforced in the query). Ranking is BM25, blended with embedding cosine when `OPENAI_API_KEY` is set. Chunks keep page and section for citations. Embeddings are stored as `Float[]` and ranked in the app; move to pgvector once the Postgres host supports it.

## 3. Automatic data update engine (`lib/updater`)
1. **Source registry** (`data_sources`): name, URL, type, authority, reliability, active, categories. New sources start **inactive**; seeded examples are inactive too.
2. **Collector** (`collector.ts`): timeouts, retries with backoff on 429/5xx (honours `Retry-After`), robots.txt respected, size/content-type limits. 401/403/CAPTCHA are recorded as failures and **never retried or bypassed**.
3. **Change detection**: SHA-256 of whitespace-normalised text; unchanged sources are skipped.
4. **Extraction** (`extract.ts`): a model proposes `{state, field, value, quote}`. Candidates are dropped unless the field is whitelisted, the value type-checks, and the **quote appears verbatim in the stored snapshot**.
5. **Proposed change** rows hold old/new value, evidence, URLs, risk, status. Production data is never overwritten directly.
6. **Three verifiers** (`verify.ts`): slots 1–3 independently return the strict JSON schema in `verifier-schema.ts`. A missing slot or invalid output counts as *no approval*.
7. **Consensus** (`consensus.ts`, pure): 3/3 ACCEPT + evidence found + all `HIGH` source quality + no contradiction/flag + confidence ≥ 0.85 + source reliability ≥ 0.8 + risk ≤ `LOW` → AUTO_APPROVED. 2/3 or any flag → human review. Majority reject / no evidence → REJECTED. **MEDIUM and HIGH risk always need a human** (matches the spec's dry-run example; relax via `autoApproveMaxSensitivity` in code if you choose).
8. **Apply** (`store.ts`): one DB transaction re-reads the live value, refuses STALE proposals, validates/coerces the value, updates the record, writes a `DataVersion`, marks the change APPLIED, and writes the audit log.
9. **Versions & rollback**: each field has v1, v2, … Rollback restores the old value as a **new** version (`rollbackOfId`), only for the latest version. `explainVersion()` answers "why did GeoNaija change this?": cycle → snapshot (hash, URL, time) → evidence quote → three verifier results → human decision.
10. **Scheduler**: `vercel.json` calls `/api/cron/update` weekly; `runScheduledIfDue` starts a cycle only when `UPDATE_INTERVAL_MONTHS` (default 6) has elapsed, resumes paused cycles, and stops with status PAUSED at a time budget so serverless limits are respected. Auth is `Authorization: Bearer $CRON_SECRET` (fails closed if unset).
11. **Controls**: dry run, manual start, pause, resume, cancel, retry (resume a FAILED cycle), single source / state / field (`--source --state --field`).

Updatable fields and risk levels are in `policy.ts` (governor, capital = HIGH; population, area, infrastructure, economy, contacts = MEDIUM; descriptive/tourism/agriculture = LOW). Anything else is rejected.

### CLI
```
npm run update:seed-sources                    # register starter sources (inactive)
npm run update:dry-run [-- --source "NAME" --state Kano --field governorName]
npm run update:test                            # dry run, max 3 changes
npm run update:verify -- --change <id>         # re-run the 3 verifiers on one stored change
npm run update:run                             # real cycle
```
Dry-run output per change: OLD / PROPOSED / Source / Verifier (e.g. `3/3 ACCEPT`) / Risk / Action (`WOULD REQUIRE HUMAN REVIEW`).

## 4. Education, projects, research, travel
- **Education** (`lib/education`): mastery (EMA + spaced-review interval), quiz evaluation, deterministic study plan weighted by weakness with revision/mock phases. API: `/api/learning/study-plan`, `/api/learning/mastery`. No grade guarantees anywhere.
- **Projects** (`lib/projects`, `/api/projects/*`): `analyze` extracts hard limits (pages/slides/words/referencing style) deterministically plus an AI requirements analysis; `export` builds real **PPTX** (native charts, ≤6 bullets per slide, auto-split), **PDF**, **DOCX** from one validated `ProjectSpec` with 9 themes and shared branding.
- **Presentation coach**: `mode: "coach"` on `/api/si/chat` — one examiner question at a time, 1–5 scoring, weakest area.
- **Data analysis**: `/api/data/analyze` (CSV) → deterministic summaries, correlations, group comparison with Welch t-test.
- **Travel**: `/api/travel/plan` — naira budget split is computed by code (always sums exactly, 10 % contingency); the model writes the itinerary around it and must label prices/hours as estimates. No live web data is fetched.

## 5. Data model
Existing: `states`, `resources`, `ContactMessage`, `CurriculumTopic` (the last two were in the schema but malformed and unmigrated). New: `profiles`, `referrals`, `businesses`, `ai_requests`, `learning_profiles`, `mastery_records`, `study_plans`, `knowledge_documents`, `document_chunks`, `projects`, `project_exports`, `data_sources`, `source_snapshots`, `update_cycles`, `proposed_changes`, `verification_results`, `data_versions`, `review_actions`, `update_logs`, `audit_logs`.

## 6. Security
Keys server-side only · Clerk auth, optional (app runs without it; **admin fails closed**) · roles STUDENT/TEACHER/RESEARCHER/INSTITUTION/ADMIN, admin bootstrap via verified-email allow-list `ADMIN_EMAILS` · every admin server action re-checks the role · zod validation on all inputs · uploads validated by extension **and** signature, 10 MB cap, 25 docs/user · documents are private to their owner (query-level) · rate limits (in-memory per instance — use Redis/Upstash for hard limits) · SSRF-limited collector (http/https, approved sources only) · AI/external output is never executed; engine can only write whitelisted `State` fields · audit log for approvals, rollbacks, source changes.
Admins have no UI for reading students' private documents.

## 7. Deployment
1. Set env vars from `.env.example` in Vercel. 2. `npx prisma migrate deploy`. 3. `npx prisma db seed`-equivalent scripts as before (`prisma/seed.ts`, `prisma/seed-curriculum.ts`). 4. `npm run update:seed-sources`, then review/activate sources at `/admin/sources`. 5. Run `npm run update:dry-run` before enabling real cycles.
**If your production DB was created with `prisma db push`** (the old schema suggests ContactMessage/CurriculumTopic may exist there): migration `…add_contact_and_curriculum` is guarded with `IF NOT EXISTS`, so it is safe; verify with `npx prisma migrate diff --from-config-datasource --to-schema prisma/schema.prisma`.

## 8. Testing
`npm test` runs 75 tests (`node:test`): AI routing/fallback/validation/orchestration, calculator & stats, RAG, upload/rate-limit security, consensus matrix, risk policy, collector (robots, 403, 429, 5xx, timeouts), versioning, education, budget, PPTX/PDF/DOCX validity, CSV analysis. The 15 engine tests need `DATABASE_URL` pointing at a **dedicated test database whose name contains `test`** (they truncate tables and refuse to run otherwise) and cover dry run, auto-apply, human review, rollback, stale/conflicting sources, failed sources, duplicate cycles, pause/resume/cancel, scheduler interval, transactional failure. `npm run e2e:games` plays every game in a real browser (needs the app running, `puppeteer-core`, and `CHROME_PATH` to your Chrome/Edge, e.g. `set CHROME_PATH=C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe` on Windows). `npm run benchmark` runs a starter benchmark against configured models (not yet run — needs API keys).
