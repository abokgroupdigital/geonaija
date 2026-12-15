# GeoNaija

**Version 2.1.5**

Nigeria's atlas, learning platform and SI engine: 36 states + FCT, resources, games, NERDC curriculum, and (new) the GeoNaija SI (System Intelligence) Engine with a verified automatic data-update engine.

```bash
npm install
cp .env.example .env        # fill DATABASE_URL (the zip does not include your .env — copy your existing one) (+ AI keys / Clerk keys when ready)
npm run db:setup            # applies migrations + loads the 37 states and curriculum
npm run dev
```
- `/si` — SI workspace · `/admin` — admin (needs Clerk + `ADMIN_EMAILS`; in production served on its own address via `ADMIN_HOST`, see CHANGES.md) · `/life` — local businesses
- Games: `/games` (Find the State, Map Puzzle, State Quiz, GeoNaija Life) · `npm run e2e:games` plays them in a real browser
- `npm test` · `npm run typecheck` · `npm run lint` · `npm run build`
- Docs: [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) · change report: [`CHANGES.md`](CHANGES.md)

**Photos: state banners, attractions, universities and governors**
```powershell
npm run db:migrate                              # one-time per update: adds the photo columns/table (works through Supabase's pooler)
npm run images:fetch -- --state Kano            # try ONE state first
npm run images:review -- list                   # open every preview link and check it
npm run images:review -- approve --state Kano
npm run images:fetch                            # then ALL 37 states (~10-20 minutes; safe to stop with Ctrl+C and re-run — it resumes)
npm run images:review -- list
npm run images:review -- approve --all          # only after you have checked the list!
```
`--kind governors|banner|attractions|universities` limits what is fetched. Photos are only *proposed* (never shown) until you approve them, and each shows its credit + licence.

**Governors need extra care.** The finder only proposes a portrait when the full name matches (at least two name parts), the text mentions "governor" or "Nigeria", the licence is free, and the file is a person-style photo, but it can still be wrong — **look at every governor preview and reject any you are not sure of** (`npm run images:review -- reject --state Kano`). A governor photo is tied to the name it was approved for: if the governor's name changes (including through the update engine) the old photo disappears automatically until a new one is approved.

**Pictures for every state: governors (the FCT shows its Minister), Government House (under the contact address; the FCT Administration headquarters for the FCT), attractions and universities.** Photos are only ever shown once approved, with their credit and licence. See where you stand, then fill the gaps:

```
npm run images:coverage -- --list     # how many of each are shown / awaiting approval / missing, and which ones
npm run images:fetch                  # propose free-licence photos from Wikimedia Commons for everything (needs internet)
npm run images:review -- list         # check each proposal really shows the right person / building / place, then:
npm run images:review -- approve --all        (or --state Kano)
```

Photos you took or were given: put the files in `public/images/governors/`, `public/images/government-houses/` and `public/images/places/`, describe them in `public/images/manifest.json` (copy `scripts/image-manifest.example.json`; every entry needs a credit and a licence) and run `npm run images:import` to check it, then `npm run images:import -- --apply`. Admins can also upload one at a time under Admin → Content, and approve proposals under Admin → Images. A governor's photo is tied to the person in office: when a governor changes, the old photo stops showing until a new one is added.

Your own photos (best quality, no licence worries): put the file in `public/images/states/`, `public/images/places/` or `public/images/governors/` and run
`npm run images:review -- set --state Kano --kind governor --url /images/governors/kano.jpg --credit "Your Name" --license "Own work"`
(`--kind banner|attraction|university`; attraction/university also need `--name "Exact Name"`).

**Database trouble? Run `npm run db:doctor`** — a read-only check that never uses the Prisma CLI (so it can't hang), compares your live database with `prisma/schema.prisma` column by column, and says exactly what is missing. `npm run db:seed` loads the 37 states and curriculum (safe to re-run) without the Prisma CLI.

**Supabase and `prisma migrate` errors (`P1017`, `P1002 … advisory lock`)?** Your `DATABASE_URL` is using port **6543** (the transaction pooler). Change the port to **5432** (the session pooler, same host) — or keep 6543 and add a `DIRECT_URL` with the 5432 address. If your tables already exist, you don't need `migrate` at all: run `npm run db:doctor`, then `npm run db:seed`.

**Seeing `The table public.states does not exist`?** Your database has no tables yet: run `npm run db:setup` (make sure `DATABASE_URL` points at the database you mean to use). On startup the server now prints a clear message when the database is missing tables, empty, or unreachable.

Next.js 16 note: see `AGENTS.md` — read `node_modules/next/dist/docs/` before changing framework conventions (this repo uses `proxy.ts`, not `middleware.ts`).
