import prisma from "@/lib/prisma";
import { reviewAction } from "../actions";

export default async function Reviews() {
  const changes = await prisma.proposedChange.findMany({ where: { status: "NEEDS_HUMAN_REVIEW" }, orderBy: { createdAt: "desc" }, take: 50, include: { verifications: { orderBy: { verifierIndex: "asc" } }, snapshot: { include: { source: true } } } });
  const names = new Map((await prisma.state.findMany({ where: { id: { in: changes.map((c) => c.entityId) } }, select: { id: true, name: true } })).map((s) => [s.id, s.name]));
  return (
    <div className="space-y-4">
      <h1 className="font-display text-xl font-bold text-ink">Pending reviews</h1>
      {changes.length === 0 && <p className="text-sm text-muted">Nothing waiting for review.</p>}
      {changes.map((c) => (
        <article key={c.id} className="rounded-xl border border-border bg-white p-4 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-ink">{names.get(c.entityId) ?? c.entityId} · {c.field}</h2>
            <span className="rounded-full bg-mint px-2 py-0.5 text-xs text-primary">{c.sensitivity} risk · {c.consensus}</span>
          </div>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <div className="rounded-lg bg-page p-2"><p className="text-xs text-muted">Current</p><p className="break-words">{JSON.stringify(c.oldValue)}</p></div>
            <div className="rounded-lg bg-page p-2"><p className="text-xs text-muted">Proposed</p><p className="break-words">{JSON.stringify(c.proposedValue)}</p></div>
          </div>
          <p className="mt-2 text-xs text-muted">Evidence: “{c.evidence}”</p>
          <p className="text-xs text-muted">Source: {c.snapshot?.source.name} · {c.sourceUrls.join(", ")}</p>
          <p className="mt-1 text-xs text-muted">Why review: {c.decisionReason}</p>
          <ul className="mt-2 text-xs">{c.verifications.map((v) => <li key={v.id}>Verifier {v.verifierIndex} ({v.provider}): <b>{v.decision}</b> {Math.round(v.confidence * 100)}% — {v.reason}</li>)}</ul>
          <form action={reviewAction} className="mt-3 flex flex-wrap gap-2">
            <input type="hidden" name="id" value={c.id} />
            <input name="note" placeholder="Note (optional)" className="min-w-0 flex-1 rounded-lg border border-border px-3 py-1.5 text-sm" />
            <button name="decision" value="APPROVE" className="rounded-lg bg-primary px-4 py-1.5 font-semibold text-white">Approve & apply</button>
            <button name="decision" value="REJECT" className="rounded-lg border border-border px-4 py-1.5 font-semibold text-ink">Reject</button>
          </form>
        </article>
      ))}
    </div>
  );
}
