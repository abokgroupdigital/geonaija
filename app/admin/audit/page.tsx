import prisma from "@/lib/prisma";

export default async function Audit() {
  const rows = await prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
  return (
    <div className="space-y-2 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Audit log</h1>
      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-left text-xs"><tbody>{rows.map((r) => <tr key={r.id} className="border-t border-border"><td className="p-2">{r.createdAt.toISOString().slice(0, 19).replace("T", " ")}</td><td>{r.action}</td><td>{r.entityType} {r.entityId?.slice(-8)}</td><td>{r.actorId}</td></tr>)}</tbody></table>
      </div>
    </div>
  );
}
