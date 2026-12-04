import Link from "next/link";
import prisma from "@/lib/prisma";
import { cycleControlAction, startCycleAction } from "../actions";
import { intervalMonths } from "@/lib/updater/schedule";

export default async function Updates() {
  const cycles = await prisma.updateCycle.findMany({ orderBy: { createdAt: "desc" }, take: 30, include: { _count: { select: { changes: true } } } });
  return (
    <div className="space-y-4">
      <h1 className="font-display text-xl font-bold text-ink">Update cycles</h1>
      <p className="text-sm text-muted">Scheduled every {intervalMonths()} months. Dry runs never change live data.</p>
      <form action={startCycleAction} className="flex items-center gap-3 rounded-xl border border-border bg-white p-4 text-sm">
        <label className="flex items-center gap-2"><input type="checkbox" name="dryRun" defaultChecked /> Dry run</label>
        <button className="rounded-lg bg-primary px-4 py-1.5 font-semibold text-white">Start cycle</button>
      </form>
      <div className="overflow-x-auto rounded-xl border border-border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-muted"><tr><th className="p-2">Started</th><th>Status</th><th>Trigger</th><th>Dry</th><th>Changes</th><th /></tr></thead>
          <tbody>
            {cycles.map((c) => (
              <tr key={c.id} className="border-t border-border">
                <td className="p-2"><Link className="text-primary hover:underline" href={`/admin/updates/${c.id}`}>{c.createdAt.toISOString().slice(0, 16).replace("T", " ")}</Link></td>
                <td>{c.status}</td><td>{c.trigger}</td><td>{c.dryRun ? "yes" : "no"}</td><td>{c._count.changes}</td>
                <td>
                  <form action={cycleControlAction} className="flex gap-1">
                    <input type="hidden" name="id" value={c.id} />
                    {c.status === "RUNNING" && <button name="op" value="pause" className="text-xs underline">Pause</button>}
                    {(c.status === "PAUSED" || c.status === "FAILED") && <button name="op" value="resume" className="text-xs underline">Resume</button>}
                    {["RUNNING", "PAUSED", "PENDING"].includes(c.status) && <button name="op" value="cancel" className="text-xs underline">Cancel</button>}
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
