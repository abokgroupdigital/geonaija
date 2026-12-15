/* Review and approve proposed photos.
 *   npm run images:review -- list
 *   npm run images:review -- approve --all                 approve every pending photo
 *   npm run images:review -- approve --state Kano          approve one state's pending photos
 *   npm run images:review -- reject --state Kano --name "Zuma Rock"
 *   npm run images:review -- set --state Kano --kind banner --url /images/states/kano.jpg --credit "Your Name" --license "Own work"
 *   npm run images:review -- set --state Kano --kind governor --url /images/governors/kano.jpg --credit "Your Name" --license "Own work"
 *   npm run images:review -- set --state Kano --kind government-house --url /images/government-houses/kano.jpg --credit "Your Name" --license "Own work"
 *   npm run images:review -- set --state Kano --kind attraction --name "Gidan Makama" --url https://... --credit "..." --license "CC BY 4.0"
 * Own photos: put the file in public/images/ (e.g. public/images/states/kano.jpg) and use the URL /images/states/kano.jpg
 */
import "dotenv/config";
import prisma from "@/lib/prisma";
import { imageUrlAllowed } from "@/lib/images/commons";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const flag = (n: string) => process.argv.includes(`--${n}`);

async function main() {
  const cmd = process.argv[2];
  const stateName = arg("state");
  const stateFilter = stateName ? { name: stateName } : {};

  if (cmd === "list") {
    const banners = await prisma.state.findMany({ where: { ...stateFilter, imageStatus: "PENDING" }, orderBy: { name: "asc" } });
    const places = await prisma.place.findMany({ where: { imageStatus: "PENDING", state: stateFilter }, include: { state: true }, orderBy: [{ state: { name: "asc" } }, { name: "asc" }] });
    const govs = await prisma.state.findMany({ where: { ...stateFilter, governorPhotoStatus: "PENDING" }, orderBy: { name: "asc" } });
    for (const g of govs) console.log(`[governor] ${g.name} · ${g.governorName}\n    ${g.governorPhotoLicense} · ${g.governorPhotoCredit}\n    preview: ${g.governorPhotoUrl}\n    page:    ${g.governorPhotoSourceUrl}\n    ⚠ Check carefully that this really is ${g.governorName}.`);
    const houses = await prisma.state.findMany({ where: { ...stateFilter, governmentHousePhotoStatus: "PENDING" }, orderBy: { name: "asc" } });
    for (const h of houses) console.log(`[government house] ${h.name}\n    ${h.governmentHousePhotoLicense} · ${h.governmentHousePhotoCredit}\n    preview: ${h.governmentHousePhotoUrl}\n    page:    ${h.governmentHousePhotoSourceUrl}`);
    for (const b of banners) console.log(`[banner] ${b.name}\n    ${b.imageLicense} · ${b.imageCredit}\n    preview: ${b.imageUrl}\n    page:    ${b.imageSourceUrl}`);
    for (const p of places) console.log(`[${p.kind.toLowerCase()}] ${p.state.name} · ${p.name}\n    ${p.imageLicense} · ${p.imageCredit}\n    preview: ${p.imageUrl}\n    page:    ${p.imageSourceUrl}`);
    console.log(`\n${govs.length + houses.length + banners.length + places.length} pending. Open the preview links to check each photo really shows the right place.`);
    return;
  }

  if (cmd === "approve" || cmd === "reject") {
    if (!stateName && !flag("all")) throw new Error(`Use --all or --state <name> with ${cmd}.`);
    const status = cmd === "approve" ? "APPROVED" : "REJECTED";
    const name = arg("name");
    const s = await prisma.state.updateMany({ where: { ...stateFilter, imageStatus: "PENDING" }, data: { imageStatus: status } });
    const g = name ? { count: 0 } : await prisma.state.updateMany({ where: { ...stateFilter, governorPhotoStatus: "PENDING" }, data: { governorPhotoStatus: status } });
    const h = name ? { count: 0 } : await prisma.state.updateMany({ where: { ...stateFilter, governmentHousePhotoStatus: "PENDING" }, data: { governmentHousePhotoStatus: status } });
    const p = await prisma.place.updateMany({ where: { imageStatus: "PENDING", state: stateFilter, ...(name ? { name } : {}) }, data: { imageStatus: status } });
    console.log(`${status.toLowerCase()}: ${s.count} banner(s), ${g.count} governor photo(s), ${h.count} government house photo(s), ${p.count} place photo(s)`);
    return;
  }

  if (cmd === "set") {
    const url = arg("url"), credit = arg("credit"), license = arg("license");
    const kind = arg("kind") ?? "banner";
    if (!stateName || !url || !credit || !license) throw new Error('Needs --state, --url, --credit and --license (e.g. --license "Own work").');
    if (!imageUrlAllowed(url)) throw new Error("--url must be https://… or a file under /images/ (e.g. /images/states/kano.jpg).");
    const state = await prisma.state.findUnique({ where: { name: stateName } });
    if (!state) throw new Error(`No state named "${stateName}".`);
    const data = { imageUrl: url, imageCredit: credit, imageLicense: license, imageSourceUrl: arg("source") ?? null, imageStatus: "APPROVED" as const };
    if (kind === "governor") {
      if (!state.governorName) throw new Error(`${stateName} has no governor name on record.`);
      await prisma.state.update({ where: { id: state.id }, data: { governorPhotoUrl: url, governorPhotoCredit: credit, governorPhotoLicense: license, governorPhotoSourceUrl: arg("source") ?? null, governorPhotoStatus: "APPROVED", governorPhotoFor: state.governorName } });
    } else if (kind === "government-house") {
      await prisma.state.update({ where: { id: state.id }, data: { governmentHousePhotoUrl: url, governmentHousePhotoCredit: credit, governmentHousePhotoLicense: license, governmentHousePhotoSourceUrl: arg("source") ?? null, governmentHousePhotoStatus: "APPROVED" } });
    } else if (kind === "banner") await prisma.state.update({ where: { id: state.id }, data });
    else {
      const name = arg("name"); if (!name) throw new Error("--name is required for attraction/university photos.");
      const k = kind === "university" ? "UNIVERSITY" : kind === "festival" ? "FESTIVAL" : kind === "industry" ? "INDUSTRY" : "ATTRACTION";
      await prisma.place.upsert({ where: { stateId_kind_name: { stateId: state.id, kind: k, name } }, update: data, create: { stateId: state.id, kind: k, name, ...data } });
    }
    console.log(`✔ Saved and approved (${kind}) for ${stateName}.`);
    return;
  }
  console.log("Commands: list | approve --all | approve --state X | reject --state X [--name N] | set --state X --kind banner|governor|government-house|attraction|festival|industry|university [--name N] --url U --credit C --license L");
}
main().catch((e) => { console.error("✖", (e as Error).message); process.exit(1); }).finally(() => prisma.$disconnect());
