import Link from "next/link";
import prisma from "@/lib/prisma";
import { usableModels, loadModelConfigs } from "@/lib/si/config";

export default async function AdminHome() {
  const monthStart = new Date(); monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
  const dayStart = new Date(); dayStart.setUTCHours(0, 0, 0, 0);
  const [pending, cycles, today, month, agg, failed, states, users] = await Promise.all([
    prisma.proposedChange.count({ where: { status: "NEEDS_HUMAN_REVIEW" } }),
    prisma.updateCycle.count(),
    prisma.aiRequest.count({ where: { createdAt: { gte: dayStart } } }),
    prisma.aiRequest.count({ where: { createdAt: { gte: monthStart } } }),
    prisma.aiRequest.aggregate({ where: { createdAt: { gte: monthStart } }, _sum: { costUsd: true }, _avg: { latencyMs: true } }),
    prisma.aiRequest.count({ where: { createdAt: { gte: monthStart }, status: "FAILED" } }),
    prisma.state.count(),
    prisma.profile.count(),
  ]);
  const configured = loadModelConfigs(); const usable = new Set(usableModels().map((m) => m.slot));
  const card = (label: string, value: string | number, href?: string) => (
    <div className="rounded-xl border border-border bg-white p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-display text-2xl font-bold text-ink">{href ? <Link href={href} className="hover:text-primary">{value}</Link> : value}</p>
    </div>
  );
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {card("Pending reviews", pending, "/admin/reviews")}
        {card("Update cycles", cycles, "/admin/updates")}
        {card("SI requests today", today)}
        {card("SI requests this month", month)}
        {card("Est. cost this month (USD)", (agg._sum.costUsd ?? 0).toFixed(2))}
        {card("Avg latency (ms)", Math.round(agg._avg.latencyMs ?? 0))}
        {card("SI failures this month", failed)}
        {card("States / users", `${states} / ${users}`)}
      </div>
      <section className="rounded-xl border border-border bg-white p-4">
        <h2 className="font-display font-semibold text-ink">SI models</h2>
        <ul className="mt-2 space-y-1 text-sm">
          {[1, 2, 3].map((slot) => {
            const m = configured.find((c) => c.slot === slot);
            return <li key={slot} className="flex justify-between"><span>Model {slot}: {m ? `${m.provider} / ${m.name}` : "not configured"}</span><span className={usable.has(slot as 1) ? "text-primary" : "text-muted"}>{!m ? "—" : usable.has(slot as 1) ? "Active" : "Missing API key"}</span></li>;
          })}
        </ul>
      </section>
    </div>
  );
}
