import { timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { runScheduledIfDue } from "@/lib/updater/engine";

export const maxDuration = 300;

function authorised(req: Request): boolean {
  const secret = process.env.CRON_SECRET || process.env.UPDATE_CRON_SECRET;
  if (!secret) return false; // fail closed
  const given = req.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const a = Buffer.from(given), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Thin trigger only: the scheduler decides *whether* a cycle is due; the engine does the work. */
export async function GET(req: Request) {
  if (!authorised(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  try {
    const r = await runScheduledIfDue({ timeBudgetMs: 240_000 });
    if (r.started) { // a cycle may have applied approved changes: let cached public pages pick them up
      revalidateTag("states", "max"); revalidateTag("resources", "max");
      for (const p of ["/", "/states", "/compare", "/resources"]) revalidatePath(p);
      revalidatePath("/states/[name]", "page");
    }
    return Response.json(r.started ? { started: true, cycleId: r.report.cycleId, status: r.report.status, changes: r.report.items.length } : { started: false, reason: r.reason });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Update failed" }, { status: 500 });
  }
}
