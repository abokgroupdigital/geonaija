import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { createOrchestrator } from "@/lib/si";
import { usableModels } from "@/lib/si/config";
import { splitBudget, formatNaira } from "@/lib/travel/budget";
import { clientKey, rateLimit, tooMany } from "@/lib/security/ratelimit";

export const maxDuration = 60;

const Body = z.object({
  budgetNaira: z.number().positive().max(1_000_000_000),
  days: z.number().int().min(1).max(30),
  travellers: z.number().int().min(1).max(20).optional(),
  style: z.enum(["budget", "standard", "comfort"]).optional(),
  destination: z.string().trim().max(80).optional(),
  interests: z.string().trim().max(300).optional(),
});

export async function POST(req: Request) {
  const user = await apiUser();
  const rl = rateLimit(`travel:${clientKey(req, user?.id)}`, user ? 10 : 4, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const b = parsed.data;

  // The budget arithmetic is deterministic; the model only writes the itinerary around it.
  let breakdown;
  try { breakdown = splitBudget({ totalNaira: b.budgetNaira, days: b.days, travellers: b.travellers, style: b.style }); }
  catch (e) { return Response.json({ error: e instanceof Error ? e.message : "Invalid budget" }, { status: 400 }); }

  if (usableModels().length === 0) return Response.json({ breakdown, itinerary: null, note: "GeoNaija SI is not configured; showing the budget split only." });

  const budgetText = breakdown.lines.map((l) => `${l.category}: ${formatNaira(l.naira)}`).join("; ") + `; Contingency: ${formatNaira(breakdown.contingencyNaira)}`;
  const r = await createOrchestrator().handle({
    userId: user?.id ?? null,
    forceAgent: "travel",
    skipTripTable: true, // this endpoint returns its own `breakdown`
    message: `Plan a ${b.days}-day trip in Nigeria${b.destination ? ` focused on ${b.destination}` : ""} for ${b.travellers ?? 1} traveller(s) with a total budget of ${formatNaira(b.budgetNaira)}. ${b.interests ? `Interests: ${b.interests}. ` : ""}Use this exact budget split (computed by a calculator, do not change it): ${budgetText}. Give Morning / Afternoon / Evening for each day with location, activity, travel time and estimated cost. Current prices and opening hours must be labelled as estimates.`,
  });
  return Response.json({ breakdown, itinerary: r.status === "FAILED" ? null : r.answer, sources: r.sources, warnings: breakdown.warnings });
}
