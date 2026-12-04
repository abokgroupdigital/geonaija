import prisma from "@/lib/prisma";
import { rollbackAction } from "../actions";

export default async function Versions() {
  const versions = await prisma.dataVersion.findMany({ orderBy: { createdAt: "desc" }, take: 50, include: { change: { include: { snapshot: { include: { source: true } }, verifications: true } } } });
  const names = new Map((await prisma.state.findMany({ select: { id: true, name: true } })).map((s) => [s.id, s.name]));
  return (
    <div className="space-y-3 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Data versions</h1>
      <p className="text-muted">Why did GeoNaija change this? Each row links the value to its source, evidence, verifiers and approver. Rollbacks add a new version; history is never deleted.</p>
      {versions.map((v) => (
        <article key={v.id} className="rounded-xl border border-border bg-white p-3">
          <p className="font-medium">{names.get(v.entityId) ?? v.entityId} · {v.field} · v{v.version} {v.rollbackOfId ? "(rollback)" : ""}</p>
          <p className="text-muted">{JSON.stringify(v.oldValue)} → {JSON.stringify(v.newValue)}</p>
          <p className="text-xs text-muted">{v.createdAt.toISOString().slice(0, 16)} · approved by {v.approvedBy} · cycle {v.cycleId?.slice(-8)} · {v.sourceUrls.join(", ")}</p>
          {v.change && <p className="text-xs text-muted">Evidence: “{v.change.evidence}” · {v.change.consensus} · {v.change.verifications.map((x) => `${x.provider}:${x.decision}`).join(" ")}</p>}
          <form action={rollbackAction} className="mt-1"><input type="hidden" name="id" value={v.id} /><button className="text-xs underline">Roll back</button></form>
        </article>
      ))}
    </div>
  );
}
