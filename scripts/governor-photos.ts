/* Governor (and FCT Minister) photo coverage and bulk registration.
 *   npm run images:governors -- status                    which of the 37 profiles have a photo, and what each still needs
 *   npm run images:governors -- import                    CHECK public/images/governors/manifest.json (changes nothing)
 *   npm run images:governors -- import --apply            save every valid entry (approved, tied to the current governor)
 *   npm run images:governors -- import --apply --replace  also overwrite an existing approved photo
 *
 * Finding photos automatically is still `npm run images:fetch -- --kind governors` followed by `npm run images:review`.
 * Manifest (see scripts/governor-photos.manifest.example.json), keys are the state names exactly as on the site:
 *   { "Kano": { "file": "kano.jpg", "credit": "Photographer or source", "license": "CC BY-SA 4.0", "source": "https://…" } }
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import prisma from "@/lib/prisma";
import { governorCoverage, planGovernorImport, type Manifest } from "@/lib/images/governor-import";

const flag = (n: string) => process.argv.includes(`--${n}`);
const MANIFEST = path.join(process.cwd(), "public", "images", "governors", "manifest.json");
const SELECT = { id: true, name: true, governorName: true, governorPhotoUrl: true, governorPhotoStatus: true, governorPhotoFor: true, governorPhotoCredit: true } as const;

async function main() {
  const cmd = process.argv[2];
  const states = await prisma.state.findMany({ select: SELECT, orderBy: { name: "asc" } });

  if (cmd === "status") {
    const rows = governorCoverage(states);
    const label = { APPROVED: "✔ shown", PENDING: "… awaiting your approval", REJECTED: "✖ rejected", NONE: "– no photo", STALE: "! photo is of a previous holder (hidden)", NO_NAME: "! no name on record" } as const;
    for (const r of rows) console.log(`${r.state.padEnd(27)} ${r.role.padEnd(9)} ${(r.person ?? "—").padEnd(28)} ${label[r.status]}${r.credit && r.status === "APPROVED" ? ` · ${r.credit}` : ""}`);
    const n = (s: string) => rows.filter((r) => r.status === s).length;
    console.log(`\n${rows.length} profiles: ${n("APPROVED")} shown · ${n("PENDING")} awaiting approval · ${n("NONE")} without a photo · ${n("STALE")} stale · ${n("REJECTED")} rejected`);
    if (n("PENDING")) console.log("Review the pending ones:   npm run images:review -- list     then   npm run images:review -- approve --state <name>");
    if (n("NONE") + n("REJECTED") + n("STALE")) console.log("Find the rest:             npm run images:fetch -- --kind governors      (needs internet; proposals are never shown until you approve them)\nOr add your own:           put files in public/images/governors/ + manifest.json, then  npm run images:governors -- import --apply");
    return;
  }

  if (cmd === "import") {
    if (!fs.existsSync(MANIFEST)) throw new Error(`No manifest at public/images/governors/manifest.json. Copy scripts/governor-photos.manifest.example.json there and fill it in.`);
    let manifest: Manifest;
    try { manifest = JSON.parse(fs.readFileSync(MANIFEST, "utf8")) as Manifest; } catch (e) { throw new Error(`manifest.json is not valid JSON: ${(e as Error).message}`); }
    const plan = planGovernorImport(manifest, states, { replace: flag("replace"), fileExists: (p) => fs.existsSync(path.join(process.cwd(), "public", p)) });
    const apply = flag("apply");
    let saved = 0;
    for (const it of plan) {
      if (it.action === "error") { console.log(`✖ ${it.state}: ${it.reason}`); continue; }
      if (it.action === "skip") { console.log(`– ${it.state}: ${it.reason}`); continue; }
      const st = states.find((s) => s.name === it.state)!;
      if (apply) {
        await prisma.state.update({ where: { id: st.id }, data: { governorPhotoUrl: it.url, governorPhotoCredit: it.credit, governorPhotoLicense: it.license, governorPhotoSourceUrl: it.source, governorPhotoStatus: "APPROVED", governorPhotoFor: st.governorName }, select: { id: true } });
        saved++;
      }
      console.log(`${apply ? "✔ saved" : "· would save"} ${it.state} (${st.governorName}) ← ${it.url} · ${it.license}${it.note ? ` · ${it.note}` : ""}`);
    }
    const errors = plan.filter((p) => p.action === "error").length;
    console.log(`\n${plan.length} entries: ${apply ? saved + " saved" : plan.filter((p) => p.action === "save").length + " valid (nothing changed; add --apply to save)"} · ${plan.filter((p) => p.action === "skip").length} skipped · ${errors} with problems`);
    if (errors) process.exitCode = 1;
    return;
  }
  console.log("Commands: status | import [--apply] [--replace]");
}
main().catch((e) => { console.error("✖", (e as Error).message); process.exit(1); }).finally(() => prisma.$disconnect());
