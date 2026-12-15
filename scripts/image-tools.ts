/* Picture coverage and bulk import for: governor / FCT Minister portraits, Government House photos, tourist attractions and universities.
 *   npm run images:coverage                      how many of each picture are shown, waiting for approval, or missing
 *   npm run images:coverage -- --list            ...and name every missing one
 *   npm run images:coverage -- --state Kano      just one state
 *   npm run images:import                        CHECK public/images/manifest.json (changes nothing)
 *   npm run images:import -- --apply             save every valid entry (approved, with credit + licence)
 *   npm run images:import -- --apply --replace   also overwrite photos that are already approved
 *
 * Finding photos automatically (free-licence, from Wikimedia Commons, needs internet) is:  npm run images:fetch   then   npm run images:review
 * Manifest: copy scripts/image-manifest.example.json to public/images/manifest.json. Put the files in public/images/governors/,
 * public/images/government-houses/ and public/images/places/. Every entry needs a credit and a licence.
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import prisma from "@/lib/prisma";
import { coverageReport, planImport, type Manifest, type PlaceLite, type StateLite } from "@/lib/images/photo-import";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const flag = (n: string) => process.argv.includes(`--${n}`);
const MANIFEST = path.join(process.cwd(), "public", "images", "manifest.json");

async function load(stateName?: string) {
  const where = stateName ? { name: stateName } : undefined;
  const states = (await prisma.state.findMany({
    where, orderBy: { name: "asc" },
    select: { id: true, name: true, governorName: true, governorPhotoUrl: true, governorPhotoStatus: true, governorPhotoFor: true, governorPhotoCredit: true, governmentHousePhotoUrl: true, governmentHousePhotoStatus: true, touristAttractions: true, notableInstitutions: true },
  })) as StateLite[];
  if (stateName && states.length === 0) throw new Error(`No state named "${stateName}".`);
  const places = (await prisma.place.findMany({ where: { stateId: { in: states.map((s) => s.id) } }, select: { stateId: true, kind: true, name: true, imageUrl: true, imageStatus: true } })) as PlaceLite[];
  return { states, places };
}

async function main() {
  const cmd = process.argv[2];

  if (cmd === "coverage") {
    const { states, places } = await load(arg("state"));
    for (const c of coverageReport(states, places)) {
      const k = c.counts;
      console.log(`${c.kind}: ${c.total} total · ${k.APPROVED} shown · ${k.PENDING} awaiting approval · ${k.NONE + k.REJECTED + k.STALE + k.NO_NAME} missing${k.STALE ? ` (${k.STALE} are a previous holder's photo)` : ""}${k.REJECTED ? ` · ${k.REJECTED} rejected` : ""}`);
      if (flag("list") || arg("state")) for (const m of c.missing) console.log(`    – ${m}`);
    }
    console.log("\nFind more:   npm run images:fetch  (needs internet; proposals stay hidden until you approve them)   →   npm run images:review -- list / approve");
    console.log("Your own:    files in public/images/…  +  public/images/manifest.json   →   npm run images:import -- --apply");
    return;
  }

  if (cmd === "import") {
    if (!fs.existsSync(MANIFEST)) throw new Error("No manifest at public/images/manifest.json. Copy scripts/image-manifest.example.json there and fill it in.");
    let manifest: Manifest;
    try { manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as Manifest; } catch (e) { throw new Error(`manifest.json is not valid JSON: ${(e as Error).message}`); }
    const { states, places } = await load();
    const plan = planImport(manifest, states, places, { replace: flag("replace"), fileExists: (p) => fs.existsSync(path.join(process.cwd(), "public", p)) });
    const apply = flag("apply");
    let saved = 0;
    for (const it of plan) {
      if (it.action === "error") { console.log(`✖ [${it.section}] ${it.target}: ${it.reason}`); continue; }
      if (it.action === "skip") { console.log(`– [${it.section}] ${it.target}: ${it.reason}`); continue; }
      if (apply) {
        const photo = { credit: it.credit, license: it.license, source: it.source };
        if (it.section === "governors" || it.section === "governmentHouses") {
          const st = states.find((s) => s.name === it.target)!;
          await prisma.state.update({ where: { id: st.id }, select: { id: true }, data: it.section === "governors"
            ? { governorPhotoUrl: it.url, governorPhotoCredit: photo.credit, governorPhotoLicense: photo.license, governorPhotoSourceUrl: photo.source, governorPhotoStatus: "APPROVED", governorPhotoFor: st.governorName }
            : { governmentHousePhotoUrl: it.url, governmentHousePhotoCredit: photo.credit, governmentHousePhotoLicense: photo.license, governmentHousePhotoSourceUrl: photo.source, governmentHousePhotoStatus: "APPROVED" } });
        } else {
          const [stateName, name] = it.target.split(" · ");
          const st = states.find((s) => s.name === stateName)!;
          const kind = it.section === "attractions" ? "ATTRACTION" : "UNIVERSITY";
          const data = { imageUrl: it.url, imageCredit: photo.credit, imageLicense: photo.license, imageSourceUrl: photo.source, imageStatus: "APPROVED" as const };
          await prisma.place.upsert({ where: { stateId_kind_name: { stateId: st.id, kind, name } }, update: data, create: { stateId: st.id, kind, name, ...data }, select: { id: true } });
        }
        saved++;
      }
      console.log(`${apply ? "✔ saved" : "· would save"} [${it.section}] ${it.target} ← ${it.url} · ${it.license}${it.note ? ` · ${it.note}` : ""}`);
    }
    const n = (a: string) => plan.filter((p) => p.action === a).length;
    console.log(`\n${plan.length} entries: ${apply ? `${saved} saved` : `${n("save")} valid (nothing changed; add --apply to save)`} · ${n("skip")} skipped · ${n("error")} with problems`);
    if (n("error")) process.exitCode = 1;
    return;
  }
  console.log("Commands: coverage [--list] [--state X] | import [--apply] [--replace]");
}
main().catch((e) => { console.error("✖", (e as Error).message); process.exit(1); }).finally(() => prisma.$disconnect());
