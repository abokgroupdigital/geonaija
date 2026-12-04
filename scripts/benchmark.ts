import "dotenv/config";
import { createRouter } from "@/lib/si";
import { Orchestrator } from "@/lib/si/orchestrator";
import { buildContext } from "@/lib/rag/retrieval";
import { CASES } from "@/benchmarks/cases";
import prisma from "@/lib/prisma";

/** Usage: npm run benchmark   (needs DATABASE_URL + at least one model configured). Prints accuracy, hallucination-probe pass rate, latency, cost. */
async function main() {
  const router = createRouter();
  if (router.models.length === 0) throw new Error("No AI model configured");
  const o = new Orchestrator({ router, retrieve: buildContext, log: async () => {} });
  const rows: { id: string; area: string; pass: boolean; ms: number; status: string }[] = [];
  for (const c of CASES) {
    const t = Date.now();
    const r = await o.handle({ message: c.prompt });
    rows.push({ id: c.id, area: c.area, pass: r.status !== "FAILED" && c.check(r.answer), ms: Date.now() - t, status: r.status });
    console.log(`${rows[rows.length - 1].pass ? "PASS" : "FAIL"}  ${c.id}  ${rows[rows.length - 1].ms}ms  ${r.status}`);
  }
  const pct = (xs: typeof rows) => (xs.length ? Math.round((xs.filter((x) => x.pass).length / xs.length) * 100) : 0);
  const probes = rows.filter((r) => CASES.find((c) => c.id === r.id)?.mustAdmitUncertainty);
  console.log(`\nOverall: ${pct(rows)}% (${rows.length} cases)  |  hallucination probes passed: ${pct(probes)}% (${probes.length})  |  avg latency ${Math.round(rows.reduce((a, r) => a + r.ms, 0) / rows.length)}ms`);
  for (const area of [...new Set(rows.map((r) => r.area))]) console.log(`  ${area}: ${pct(rows.filter((r) => r.area === area))}%`);
  console.log("\nNot covered by this harness yet: citation accuracy on real papers, retrieval quality (recall@k), teaching quality, file quality review, live-data accuracy. Those need human or labelled evaluation sets.");
}
main().finally(() => prisma.$disconnect());
