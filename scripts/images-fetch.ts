/* Proposes free-licence photos from Wikimedia Commons. Nothing is shown on the site until you approve it.
 *   npm run images:fetch                              all states (slow: ~1 s per item, be patient)
 *   npm run images:fetch -- --state Kano              one state
 *   npm run images:fetch -- --kind governors|government-houses|banner|attractions|universities
 *   npm run images:fetch -- --limit 20 --dry          preview only, nothing saved
 *   npm run images:fetch -- --retry-rejected
 */
import "dotenv/config";
import { proposeExtraPlaceImages, proposeImages } from "@/lib/images/fetcher";
import prisma from "@/lib/prisma";

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : undefined; };
const flag = (n: string) => process.argv.includes(`--${n}`);

async function main() {
  const kind = arg("kind");
  const kinds = kind === "governors" ? ["GOVERNOR" as const] : kind === "government-houses" ? ["GOVERNMENT_HOUSE" as const] : kind === "banner" ? ["BANNER" as const] : kind === "attractions" ? ["ATTRACTION" as const] : kind === "universities" ? ["UNIVERSITY" as const] : undefined;
  const limit = arg("limit") ? Number(arg("limit")) : undefined;
  console.log(`Searching Wikimedia Commons${flag("dry") ? " (dry run — nothing saved)" : ""}…\n`);
  const r = await proposeImages({ stateName: arg("state"), kinds, limit, dry: flag("dry"), retryRejected: flag("retry-rejected"), log: (m) => console.log(m) });
  if (!kind || kind === "attractions") {
    const x = await proposeExtraPlaceImages({ stateName: arg("state"), dry: flag("dry"), retryRejected: flag("retry-rejected"), log: (m) => console.log(m) });
    r.proposed += x.proposed; r.noMatch += x.noMatch; r.errors += x.errors;
  }
  console.log(`\nProposed ${r.proposed} · no match ${r.noMatch} · already done ${r.skipped} · errors ${r.errors}`);
  if (r.proposed && !flag("dry")) console.log("\nNext: review them →  npm run images:review -- list   then   npm run images:review -- approve --all");
}
main().catch((e) => { console.error("✖", (e as Error).message); process.exit(1); }).finally(() => prisma.$disconnect());
