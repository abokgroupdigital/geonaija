/**
 * Applies the profile-v2 content to the database. Safe to run any number of times.
 *   npm run db:enrich            apply
 *   npm run db:enrich -- --dry   show what would change, write nothing
 *
 * - Constitutional facts (LGAs, senatorial districts) are set for all 37 profiles.
 * - Per-state verified content comes from prisma/state-profiles/*.ts.
 * - Geography (LGAs, neighbours, major towns, population label) is added for all 37 profiles; see applyGeography() for the exact guards.
 * - Photos are NEVER touched here; existing image fields, approvals and credits stay exactly as they are.
 * - Names are only ever ADDED to the attraction / institution lists, so nothing already recorded is lost.
 */
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { LGA_COUNTS, senatorialDistrictsFor } from "../lib/state-facts";
import { STATE_PROFILES } from "../prisma/state-profiles";
import { CENSUS_2006, CENSUS_SOURCE, LGAS, NEIGHBOURS } from "../prisma/state-geography";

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

const GENERIC_NOTE = "Imported from the 1999 Constitution, INEC listings and the 2006 census tables; not re-checked online. Confirm: LGA names, neighbouring states, population reference, and add headquarters and major towns once checked.";

/**
 * Geography for every profile. Guards, so a rerun (or an admin's edits) is never undone:
 *  - LGA rows are created only when missing; an existing row is never renamed, unpublished or overwritten (headquarters / note are filled only when empty).
 *  - Neighbours and major towns are set only while the stored list is empty.
 *  - Population: the label (year, basis, source) is added only when the stored number equals the published 2006 census count.
 *    A stored number that equals ANOTHER state's census count is a copy error and is corrected (compare-and-set). A profile file may
 *    also replace a value it names (`population.was`). Any other difference is only flagged in editorialNotes, never changed.
 *  - editorialNotes is written only while empty.
 */
async function applyGeography() {
  const ready = await prisma.$queryRaw<{ c: string | null }[]>`SELECT table_name AS c FROM information_schema.tables WHERE table_name = 'local_government_areas'`;
  if (!ready[0]?.c) { console.error("\n✖ Run  npm run db:migrate  first (the state_geography update is not applied yet).\n"); process.exit(1); }

  const states = await prisma.state.findMany({ select: { id: true, name: true, population: true, populationBasis: true, majorTowns: true, neighbouringStates: true, editorialNotes: true, landAreaSource: true, history: true, governorName: true, governorPhotoFor: true, governorTitle: true, governorParty: true, governorAssumedOffice: true, slogan: true } });
  const tag = dry ? "[dry] " : "";
  for (const st of states) {
    const prof = STATE_PROFILES.find((p) => p.stateName === st.name);
    const notes: string[] = [];
    const data: Record<string, unknown> = {};

    // Population
    let population = st.population;
    const census = CENSUS_2006[st.name];
    if (prof?.population && prof.population.was !== undefined && population === prof.population.was) {
      population = prof.population.value; data.population = population;
      notes.push(`Population: stored ${prof.population.was.toLocaleString("en-GB")} (no stated source) was replaced by ${population.toLocaleString("en-GB")} (${prof.population.year} ${prof.population.basis.toLowerCase()}). Revert in Admin → State data if the NPC tables say otherwise.`);
    } else if (census !== undefined && population !== census) {
      const owner = Object.entries(CENSUS_2006).find(([k, v]) => k !== st.name && v === population)?.[0];
      if (owner) { notes.push(`Population: stored ${population.toLocaleString("en-GB")} is ${owner}'s 2006 census count (copy error); replaced by ${census.toLocaleString("en-GB")}.`); population = census; data.population = census; }
      else notes.push(`Population: stored ${population.toLocaleString("en-GB")} differs from the 2006 census count I hold for this state (${census.toLocaleString("en-GB")}); it may be a different release. Left unchanged and unlabelled: confirm in the NPC tables.`);
    }
    // A census figure quoted in the history text that is really ANOTHER state's count (the same copy error) is corrected, nothing else in the text.
    if (st.history && census !== undefined) {
      let fixed = st.history;
      for (const m of st.history.matchAll(/census[^.]{0,40}?(?:was|is|recorded)\s+(\d{1,3}(?:,\d{3})+)/g)) {
        const quoted = Number(m[1].replace(/,/g, ""));
        const owner = Object.entries(CENSUS_2006).find(([k, v]) => k !== st.name && v === quoted)?.[0];
        if (owner) { fixed = fixed.split(m[1]).join(census.toLocaleString("en-GB")); notes.push(`History text quoted ${owner}'s census count (${m[1]}); corrected to ${census.toLocaleString("en-GB")}.`); }
      }
      if (fixed !== st.history) data.history = fixed;
    }
    if (!st.populationBasis) {
      if (prof?.population && population === prof.population.value) Object.assign(data, { populationYear: prof.population.year, populationBasis: prof.population.basis, populationSource: prof.population.source, populationSourceUrl: prof.population.sourceUrl ?? null });
      else if (census !== undefined && population === census) Object.assign(data, { populationYear: 2006, populationBasis: "CENSUS", populationSource: CENSUS_SOURCE });
    }
    if (!st.landAreaSource && prof?.landArea) data.landAreaSource = prof.landArea.source; // other states: source stays empty and is listed in the generic editor note

    // Neighbours, towns
    if (st.neighbouringStates.length === 0 && (prof?.neighbouringStates ?? NEIGHBOURS[st.name])) data.neighbouringStates = prof?.neighbouringStates ?? NEIGHBOURS[st.name];
    if (st.majorTowns.length === 0 && prof?.majorTowns) data.majorTowns = prof.majorTowns;

    // Governor (compare-and-set; the photo stays attached when it was tied to the old spelling of the same name)
    if (prof?.governor) {
      const g = prof.governor;
      if (g.was && st.governorName === g.was) { data.governorName = g.name; if (st.governorPhotoFor === g.was) data.governorPhotoFor = g.name; }
      if (!st.governorTitle && g.title) data.governorTitle = g.title;
      if (!st.governorParty && g.party) data.governorParty = g.party;
      if (!st.governorAssumedOffice && g.assumedOffice) data.governorAssumedOffice = new Date(`${g.assumedOffice}T00:00:00.000Z`);
    }
    if (!st.slogan && prof?.slogan) data.slogan = prof.slogan;

    if (!st.editorialNotes) data.editorialNotes = [prof?.editorialNotes ?? `${st.name.toUpperCase()}: ${GENERIC_NOTE}`, ...notes.map((n) => `- ${n}`)].join("\n");

    // LGAs
    const names = LGAS[st.name] ?? [];
    let created = 0, filled = 0;
    if (!dry) {
      for (const [i, name] of names.entries()) {
        const d = prof?.lgas?.find((l) => l.name === name);
        const row = await prisma.localGovernmentArea.findUnique({ where: { stateId_name: { stateId: st.id, name } } });
        if (!row) { await prisma.localGovernmentArea.create({ data: { stateId: st.id, name, sortOrder: i, headquarters: d?.headquarters ?? null, note: d?.note ?? null }, select: { id: true } }); created++; }
        else if ((!row.headquarters && d?.headquarters) || (!row.note && d?.note)) { await prisma.localGovernmentArea.update({ where: { id: row.id }, data: { headquarters: row.headquarters ?? d?.headquarters ?? null, note: row.note ?? d?.note ?? null }, select: { id: true } }); filled++; }
      }
      for (const r of prof?.references ?? []) {
        await prisma.stateReference.upsert({ where: { stateId_label: { stateId: st.id, label: r.label } }, create: { stateId: st.id, label: r.label, publisher: r.publisher ?? null, url: r.url ?? null }, update: {}, select: { id: true } });
      }
      if (Object.keys(data).length) await prisma.state.update({ where: { id: st.id }, data, select: { id: true } });
    }
    console.log(`${tag}${st.name}: ${names.length} LGAs (${created} new, ${filled} filled), fields: ${Object.keys(data).join(", ") || "none"}`);
    for (const n of notes) console.log(`   ! ${n}`);
  }
}

main().then(applyGeography).catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
