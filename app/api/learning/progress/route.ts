import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { eraseProgress, getSummary, setTracking } from "@/lib/si/teaching/progress";

export const dynamic = "force-dynamic";
const noStore = { "Cache-Control": "no-store" };
const need = () => Response.json({ error: "Sign in to use learning progress." }, { status: 401, headers: noStore });

/** The signed-in student's own progress summary. Always scoped to the caller: there is no way to read anyone else's. */
export async function GET() {
  const u = await apiUser();
  if (!u) return need();
  return Response.json(await getSummary(u.id), { headers: noStore });
}

/** Switch progress tracking on or off. Off = nothing new is stored and stored data is not used. */
export async function PATCH(req: Request) {
  const u = await apiUser();
  if (!u) return need();
  const body = z.object({ trackProgress: z.boolean() }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send { trackProgress: true | false }." }, { status: 400, headers: noStore });
  await setTracking(u.id, body.data.trackProgress);
  return Response.json(await getSummary(u.id), { headers: noStore });
}

/** Erase every stored learning record for the caller. */
export async function DELETE() {
  const u = await apiUser();
  if (!u) return need();
  const r = await eraseProgress(u.id);
  return Response.json({ ok: true, erased: r.records }, { headers: noStore });
}
