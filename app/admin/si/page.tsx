import prisma from "@/lib/prisma";

export default async function AiUsage() {
  const since = new Date();
  since.setUTCDate(since.getUTCDate() - 30);
  const [byAgent, byModel, recentFailures] = await Promise.all([
    prisma.aiRequest.groupBy({ by: ["agent"], where: { createdAt: { gte: since } }, _count: true, _avg: { latencyMs: true } }),
    prisma.aiRequest.groupBy({ by: ["provider", "model"], where: { createdAt: { gte: since } }, _count: true, _sum: { costUsd: true, inputTokens: true, outputTokens: true } }),
    prisma.aiRequest.findMany({ where: { status: { in: ["FAILED", "UNCERTAIN"] } }, orderBy: { createdAt: "desc" }, take: 20 }),
  ]);
  return (
    <div className="space-y-6 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">SI usage (30 days)</h1>
      <section><h2 className="font-semibold">By agent</h2><ul>{byAgent.map((a) => <li key={a.agent}>{a.agent}: {a._count} requests, avg {Math.round(a._avg.latencyMs ?? 0)} ms</li>)}</ul></section>
      <section><h2 className="font-semibold">By model</h2><ul>{byModel.map((m) => <li key={`${m.provider}${m.model}`}>{m.provider}/{m.model}: {m._count} req · {m._sum.inputTokens ?? 0}/{m._sum.outputTokens ?? 0} tokens · ${(m._sum.costUsd ?? 0).toFixed(3)}</li>)}</ul></section>
      <section><h2 className="font-semibold">Recent failures & uncertain answers</h2><ul>{recentFailures.map((r) => <li key={r.id}>{r.createdAt.toISOString().slice(0, 16)} {r.status} {r.task}/{r.agent} {r.error?.slice(0, 100)}</li>)}</ul></section>
    </div>
  );
}
