import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";

export default async function CycleDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const cycle = await prisma.updateCycle.findUnique({ where: { id }, include: { changes: { include: { verifications: { orderBy: { verifierIndex: "asc" } } }, orderBy: { createdAt: "asc" } }, logs: { orderBy: { createdAt: "asc" }, take: 200 } } });
  if (!cycle) notFound();
  return (
    <div className="space-y-4 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Cycle {cycle.id.slice(-8)} — {cycle.status}{cycle.dryRun ? " (dry run)" : ""}</h1>
      {cycle.error && <p className="rounded-lg bg-red-50 p-2 text-red-700">{cycle.error}</p>}
      <section className="space-y-2">
        <h2 className="font-semibold">Proposed changes ({cycle.changes.length})</h2>
        {cycle.changes.map((c) => (
          <div key={c.id} className="rounded-xl border border-border bg-white p-3">
            <p className="font-medium">{c.field} · {c.sensitivity} · {c.status} · {c.consensus}</p>
            <p className="text-muted">OLD: {JSON.stringify(c.oldValue)} → PROPOSED: {JSON.stringify(c.proposedValue)}</p>
            <p className="text-xs text-muted">{c.decisionReason}</p>
            <ul className="mt-1 text-xs">{c.verifications.map((v) => <li key={v.id}>V{v.verifierIndex} {v.provider}/{v.model}: {v.decision} ({Math.round(v.confidence * 100)}%) {v.reason}</li>)}</ul>
          </div>
        ))}
      </section>
      <section>
        <h2 className="font-semibold">Log</h2>
        <pre className="mt-1 max-h-80 overflow-auto rounded-lg bg-white p-3 text-xs">{cycle.logs.map((l) => `${l.createdAt.toISOString().slice(11, 19)} [${l.level}] ${l.message}`).join("\n")}</pre>
      </section>
    </div>
  );
}
