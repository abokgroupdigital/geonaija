# Production environment (Vercel): SI and analytics

**Why SI worked locally but not live.** Your computer reads `.env.local`. Every `.env*` file is git-ignored (on purpose: they hold secrets), so
Vercel never receives it. On Vercel the variables must be created by hand in **Project → Settings → Environment Variables**.

**Two rules that catch most people**
1. Changes apply only to **new deployments**. After adding or editing a variable: Deployments → ⋯ on the latest → **Redeploy**.
2. Tick **Production** (and **Preview** if you test on preview URLs) for every variable. A variable saved only for *Development* does nothing live.

## SI (AI models)

A model "slot" is live only when it has a **name** and a **key**, and the key must belong to the slot's **provider**.
Supported providers: `openai`, `anthropic`, `google` (Gemini), `groq`, `openrouter`, `openai-compatible`.

| Variable | Required? | What it is |
|---|---|---|
| `AI_MODEL_1_PROVIDER` | **Yes, always set it** | One of the six above. If blank, slot 1 assumes `openai` (slot 2 `anthropic`, slot 3 `google`) and ignores a key for any other provider. |
| `AI_MODEL_1_NAME` | **Yes** | The model name exactly as your provider lists it (OpenRouter: `vendor/model`; Gemini: no `models/` prefix; no spaces). A slot without a name is ignored. |
| `AI_MODEL_1_API_KEY` | **Yes**, unless the provider-wide key below is set | The key for this slot. |
| `AI_MODEL_2_*`, `AI_MODEL_3_*` | Strongly recommended (use a *different* provider) | Same three variables: a second and third model, used when the first is rate-limited or down. |
| `OPENAI_API_KEY` `ANTHROPIC_API_KEY` `GOOGLE_GENERATIVE_AI_API_KEY` `GROQ_API_KEY` `OPENROUTER_API_KEY` `OPENAI_COMPATIBLE_API_KEY` | Optional | Provider-wide key, used by any slot of that provider that has no `AI_MODEL_N_API_KEY`. |
| `AI_MODEL_N_BASE_URL` | Only for `openai-compatible` | `https://…/v1`. Groq and OpenRouter already have theirs built in. |
| `AI_MODEL_N_CAPABILITIES` | Optional | Comma list: `fast, reasoning, math, code, research, vision, structured`. |
| `AI_MODEL_N_INPUT_PER_1M`, `AI_MODEL_N_OUTPUT_PER_1M` | Optional | USD per million tokens, for cost figures in the admin dashboard. |
| `DATABASE_URL` | **Yes** | SI saves conversations; without a reachable, migrated database you get "could not be saved". |
| `NEXT_PUBLIC_SITE_URL` | Recommended | `https://geonaija.com` (links, OpenRouter attribution). |
| `TAVILY_API_KEY` / `BRAVE_SEARCH_API_KEY` / `SERPER_API_KEY`, `SEARCH_PROVIDER`, `SI_WEB_SEARCH` | Optional | Better external search (Wikipedia/Wikivoyage need no key). |
| `EMBEDDING_PROVIDER`, `EMBEDDING_MODEL` | Optional | Document search; falls back to keyword search. |

None of these may start with `NEXT_PUBLIC_`: that prefix sends the value to every visitor's browser. Keys are read only in server code.

## Google Analytics

| Variable | Required? | What it is |
|---|---|---|
| `NEXT_PUBLIC_GA_ID` | **No.** `G-JPN2CCSQGB` is built in. | Only set it to use a different GA4 property. Format `G-XXXXXXXXXX`: **no quotes, no spaces**. It is copied into the page at *build* time, so changing it needs a redeploy. A malformed value is ignored (the default is used) and a warning appears in the logs. |

## How to check it is working

1. **Which version is live?** Compare the footer ("GeoNaija version …") on your live site with `version` in `package.json`. If it is lower, your latest
   deployments failed and the domain is still serving an old build (GA was not loading in old builds): fix the build first, then redeploy.
2. **Logs.** Vercel → Deployments → latest → **Runtime Logs**. At start-up the app prints `[GeoNaija] ✓ SI ready: slot 1 …` or `✖ SI: …` naming exactly what is missing (never a key).
3. **SI health (admin only).** Signed in as an admin, open `/api/si/health` (configuration problems) and `/api/si/health?ping=1` (one tiny live request per model).
4. **Ask SI a question** on the live site. "temporarily unavailable" with a working config means the provider rejected the key, the model name, or your quota: the ping above says which.
5. **Analytics.** Open your site, DevTools → Network, filter `collect` or `gtag`: you should see `gtag/js?id=G-…` and `g/collect` requests with status 200/204.
   Then GA → **Reports → Realtime** (choose the property that owns that ID, and turn off ad blockers). GA → **Admin → Data streams** shows the stream's ID: it must match.

## Database updates (when an admin page says "Something went wrong")

Vercel deploys the **code** but never runs **migrations**. If a release adds columns or tables and you deploy without updating the
database, every page that reads those columns fails (for the admin: States & governors, State data, Content, Verification, Photos).
Since release 2.1.5 the admin shows an amber "The database needs an update" notice naming what is missing.

Fix it from your computer, with the **production** `DATABASE_URL` (Supabase *session* pooler, port 5432) in `.env`:

```
npm run db:migrate -- --dry     # lists what is pending, changes nothing
npm run db:migrate              # applies it (each migration is one transaction; nothing is dropped; safe to re-run)
npm run db:enrich               # fills in the new data (LGAs, neighbours, population labels); safe to re-run, never overwrites edits
```

If `db:migrate` stops with `column "trackProgress" of relation "learning_profiles" already exists`, that column is already there and only the
history record is missing. Record it (Supabase → SQL editor), then run `npm run db:migrate` again:

```sql
INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, started_at, applied_steps_count)
VALUES (gen_random_uuid()::text, 'manual', now(), '20261203000000_learning_tracking', now(), 1);
```

## Running locally after a database update: keep production values out of your local `.env`

Clerk **production** keys (`pk_live_…` / `sk_live_…`) only work on `geonaija.com`. On `localhost` they fail with
*"Clerk: Production Keys are only allowed for domain geonaija.com"*. Local development needs one of:

- your Clerk **Development** keys (`pk_test_…` / `sk_test_…`), from the Clerk dashboard's *Development* instance, in `.env.local`; or
- both Clerk keys left **empty**: the site runs without sign-in (the admin stays locked).

After running `npm run db:migrate` / `db:enrich` against production, **put your local values back**: a `DATABASE_URL` that points at production makes
`npm run dev` read and write live data (admin saves, imports, SI conversations). Also leave `ADMIN_HOST` empty locally, otherwise `/admin` redirects
to `admin.geonaija.com`. Live values belong only in Vercel → Environment Variables (Production). `npm run dev` now prints a warning for each of these.
