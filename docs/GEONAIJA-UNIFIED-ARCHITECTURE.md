# GeoNaija Unified Architecture — Integration Notes

## Integration decision

This repository is the newer GeoNaija Atlas application (Next.js 16, React 19, Prisma 7 and Tailwind 4). The separate source archive describes an older Next.js 15 / Prisma 6 / Clerk / Vercel AI SDK implementation. Those files were **not copied wholesale** because doing so would introduce conflicting framework, ORM, authentication and dependency assumptions.

The current Atlas UI, state data, learning pages, games, resource pages, contact flow, database seed data and migrations are retained.

## Added foundations

- `lib/ai/providers.ts`: server-only provider adapter using native `fetch`; supports OpenAI, Anthropic and Google without adding old AI SDK dependencies.
- `lib/ai/orchestrator.ts`: deterministic first-pass task classification and task-specific system instructions.
- `app/api/si/search/route.ts`: protected SI API endpoint.
- `lib/updater/verification.ts`: parallel three-provider evidence review with strict output validation and fail-closed consensus.
- `app/api/updater/verify/route.ts`: protected verification endpoint.
- `docs/GEONAIJA-UNIFIED-ARCHITECTURE.md`: integration decisions and remaining work.

## Security boundaries

- Provider credentials are read only from server environment variables.
- SI requests require `x-geonaija-ai-key`.
- Verification requests require `Authorization: Bearer <UPDATE_CRON_SECRET>`.
- The verification service does not modify state records or commit proposed changes.
- Missing providers, malformed model output, or incomplete verification result in human review.
- High-risk changes always require human approval.
- Do not expose either access secret through a `NEXT_PUBLIC_` variable.

## Environment configuration

Copy `.env.example` to `.env` and configure the values required by the feature being tested.

`AI_MODEL_1_*` is required for SI responses. Configure all three model slots to use the 3-model verifier. Supported provider names are `openai`, `anthropic`, and `google`.

## API contracts

### POST `/api/si/search`

Headers:
- `Content-Type: application/json`
- `x-geonaija-ai-key: <GEONAIJA_AI_ACCESS_KEY>`

Body:
```json
{ "query": "Explain the geopolitical zones of Nigeria" }
```

Returns the task classification, generated answer, provider and model.

### POST `/api/updater/verify`

Headers:
- `Content-Type: application/json`
- `Authorization: Bearer <UPDATE_CRON_SECRET>`

Body:
```json
{
  "entityType": "state",
  "entityId": "NG-NAS",
  "field": "governorName",
  "oldValue": "Previous value",
  "proposedValue": "Proposed value",
  "evidence": "Quoted or extracted evidence from the approved source",
  "sourceUrl": "https://example.gov.ng/publication",
  "sourceTitle": "Official publication",
  "sourceDate": "2026-01-01",
  "risk": "HIGH"
}
```

This endpoint evaluates the proposal only. It never writes to the database. Persisting source snapshots, proposed changes, verification records, approvals, data versions and rollback requires a separately reviewed database migration and admin workflow.

## Important remaining implementation phases

The supplied architecture prompt is a long-term product specification, not proof that all features already exist. The following are not implemented by this integration:

1. Provider failover, usage metering, budgets and per-user quotas.
2. Persistent conversation history and user identity/authorization integration.
3. Document upload, parsing, embedding generation and vector retrieval.
4. Approved-source registry, collectors, source snapshots and scheduled update cycles.
5. Proposed-change persistence, human review dashboard, version history and rollback.
6. Learning profiles, mastery tracking and personalized study plans.
7. Research workspace, literature matrix and dataset analysis.
8. Project workspace and real PDF/DOCX/PPTX export pipeline.
9. Travel integrations using live verified sources.
10. Automated integration tests, end-to-end tests and production monitoring.

Do not describe these as complete until implemented and tested.

## Database note

The existing Prisma schema had the `ContactMessage` model accidentally nested inside `Resource`, which is invalid Prisma syntax. The model boundaries were corrected without changing existing fields or database mappings. No database migration was generated because this correction does not change the intended relational structure.

## Validation

Run locally:

```bash
npm ci
npx prisma validate
npx prisma generate
npm run lint
npm run build
```

The build requires valid environment variables and a reachable database only where the existing application performs build-time data access. Never paste real secrets into source control.
