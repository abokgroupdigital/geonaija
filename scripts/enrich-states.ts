/**
 * Applies the profile-v2 content to the database. Safe to run any number of times.
 *   npm run db:enrich            apply
 *   npm run db:enrich -- --dry   show what would change, write nothing
 *
 * - Constitutional facts (LGAs, senatorial districts) are set for all 37 profiles.
 * - Per-state verified content comes from prisma/state-profiles/*.ts.
 * - Photos are NEVER touched here; existing image fields, approvals and credits stay exactly as they are.
 * - Names are only ever ADDED to the attraction / institution lists, so nothing already recorded is lost.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { LGA_COUNTS, senatorialDistrictsFor } from "../lib/state-facts";
import { STATE_PROFILES } from "../prisma/state-profiles";

const dry = process.argv.includes("--dry");
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });

async function main() {
  const ready = await prisma.$queryRaw<{ c: string | null }[]>`SELECT column_name AS c FROM information_schema.columns WHERE table_name = 'states' AND column_name = 'slogan'`;
  if (!ready[0]?.c) { console.error("\n✖ The database needs its latest update first. Run:  npm run db:migrate   then   npm run db:enrich\n"); process.exit(1); }

  const states = await prisma.state.findMany({ select: { id: true, name: true, touristAttractions: true, notableInstitutions: true, lgaCount: true, senatorialDistricts: true } });
  for (const s of states) {
    const lga = LGA_COUNTS[s.name];
    if (!lga) console.warn(`! No LGA count known for "${s.name}": add it to lib/state-facts.ts`);
    const data = { lgaCount: lga ?? s.lgaCount, senatorialDistricts: senatorialDistrictsFor(s.name) };
    console.log(`${dry ? "[dry] " : ""}${s.name}: ${data.lgaCount ?? "?"} LGAs, ${data.senatorialDistricts} senatorial district(s)`);
    if (!dry) await prisma.state.update({ where: { id: s.id }, data, select: { id: true } });
  }

  for (const p of STATE_PROFILES) {
    const s = states.find((x) => x.name === p.stateName);
    if (!s) { console.warn(`! State "${p.stateName}" is not in the database: skipped`); continue; }
    const union = (a: string[], b?: string[]) => [...new Set([...a, ...(b ?? [])])];
    console.log(`${dry ? "[dry] " : ""}${p.stateName}: profile content (${p.places.length} places)`);
    if (dry) continue;
    await prisma.state.update({
      where: { id: s.id },
      data: {
        slogan: p.slogan, governorTitle: p.governorTitle, deputyGovernorName: p.deputyGovernorName, officialWebsite: p.officialWebsite,
        governmentOffices: p.governmentOffices, majorRoads: p.majorRoads, airports: p.airports, railways: p.railways, waterways: p.waterways,
        touristAttractions: union(s.touristAttractions, p.touristAttractions),
        notableInstitutions: union(s.notableInstitutions.map((n) => p.renames?.find((r) => r.kind === "UNIVERSITY" && r.from === n)?.to ?? n), p.notableInstitutions),
      },
      select: { id: true },
    });
    for (const r of p.renames ?? []) {
      const from = await prisma.place.findUnique({ where: { stateId_kind_name: { stateId: s.id, kind: r.kind, name: r.from } } });
      const to = await prisma.place.findUnique({ where: { stateId_kind_name: { stateId: s.id, kind: r.kind, name: r.to } } });
      if (from && !to) { await prisma.place.update({ where: { id: from.id }, data: { name: r.to } }); console.log(`  renamed "${r.from}" → "${r.to}" (photo kept)`); }
    }
    for (const pl of p.places) {
      const { kind, name, ...details } = pl;
      // Details only: the image columns are deliberately absent from both `create` and `update`.
      await prisma.place.upsert({
        where: { stateId_kind_name: { stateId: s.id, kind, name } },
        create: { stateId: s.id, kind, name, ...details },
        update: details,
        select: { id: true },
      });
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
