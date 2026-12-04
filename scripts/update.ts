import "dotenv/config";
import { runUpdateCycle } from "@/lib/updater/engine";
import { applyChange } from "@/lib/updater/store";
import prisma from "@/lib/prisma";
import { createRouter } from "@/lib/si";
import { runVerifiers, excerptAround } from "@/lib/updater/verify";
import { decideConsensus } from "@/lib/updater/consensus";
import { classifyRisk } from "@/lib/updater/policy";

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : undefined;
}
const flag = (n: string) => process.argv.includes(`--${n}`);

async function main() {
  const cmd = process.argv[2];

  if (cmd === "verify") {
    // Re-run the three verifiers on ONE stored proposed change (no writes besides printing).
    const id = arg("change");
    if (!id) throw new Error("Usage: update verify --change <proposedChangeId>");
    const c = await prisma.proposedChange.findUnique({ where: { id }, include: { snapshot: { include: { source: true } } } });
    if (!c || !c.snapshot) throw new Error("Change or snapshot not found");
    const state = await prisma.state.findUnique({ where: { id: c.entityId } });
    const runs = await runVerifiers(createRouter(), {
      entityType: c.entityType, entityName: state?.name ?? c.entityId, field: c.field, oldValue: c.oldValue, proposedValue: c.proposedValue, quote: c.evidence,
      excerpt: excerptAround(c.snapshot.content, c.evidence),
      source: { name: c.snapshot.source.name, url: c.snapshot.source.url, authority: c.snapshot.source.authority, reliability: c.snapshot.source.reliability, fetchedAt: c.snapshot.fetchedAt.toISOString() },
    });
    console.log(JSON.stringify(runs, null, 2));
    console.log(decideConsensus({ results: runs.map((r) => r.output), sensitivity: classifyRisk(c.entityType, c.field), evidenceQuoteFound: true, sourceReliability: c.snapshot.source.reliability }));
    return;
  }

  if (cmd === "apply") {
    const id = arg("change");
    if (!id) throw new Error("Usage: update apply --change <id>   (change must be APPROVED)");
    console.log(await applyChange(id, "system:cli", "cli"));
    return;
  }

  if (cmd === "run" || cmd === "dry-run" || cmd === "test") {
    const dryRun = cmd !== "run";
    const report = await runUpdateCycle({
      trigger: "MANUAL", dryRun, actorId: "system:cli",
      sourceName: arg("source"), stateName: arg("state"), onlyField: arg("field"),
      maxChanges: cmd === "test" ? 3 : undefined, force: dryRun || flag("force"),
    });
    console.log(`\nCycle ${report.cycleId}  status=${report.status}  ${dryRun ? "(DRY RUN — no live data changed)" : ""}`);
    for (const s of report.sources) console.log(`  source: ${s.name} → ${s.outcome}`);
    for (const i of report.items) {
      console.log(`\n${i.entity} · ${i.field}\n  OLD:      ${JSON.stringify(i.oldValue)}\n  PROPOSED: ${JSON.stringify(i.proposedValue)}\n  Source:   ${i.source}\n  Verifier: ${i.verifiers}\n  Risk:     ${i.risk}\n  Action:   ${i.action}\n  Why:      ${i.reason}`);
    }
    if (report.items.length === 0) console.log("\nNo proposed changes.");
    return;
  }

  console.log("Commands: dry-run | test | run | verify --change <id> | apply --change <id>\nOptions: --source <name> --state <name> --field <field> --force");
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); }).finally(() => prisma.$disconnect());
