import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { clearLearning, loadLearner, setLearning, summarizeProgress } from "@/lib/si/teaching/progress";

/** The signed-in student's learning progress and privacy controls. Everything here is private to the student. */
export const dynamic = "force-dynamic";
const NEEDS_SIGN_IN = { error: "Sign in to save and see your learning progress.", code: "SIGN_IN_REQUIRED" };

export async function GET() {
  const user = await apiUser();
  if (!user) return Response.json(NEEDS_SIGN_IN, { status: 401 });
  const l = await loadLearner(user.id);
  return Response.json(l ? summarizeProgress(l) : { tracking: true, level: null, topics: [], completed: [], revision: [], weakSkills: [] });
}

const Patch = z.object({ tracking: z.boolean().optional(), level: z.enum(["beginner", "elementary", "intermediate", "advanced", "exam"]).nullable().optional() }).refine((b) => b.tracking !== undefined || b.level !== undefined, "Nothing to change");

export async function PATCH(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json(NEEDS_SIGN_IN, { status: 401 });
  const parsed = Patch.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  await setLearning(user.id, { trackProgress: parsed.data.tracking, level: parsed.data.level });
  const l = await loadLearner(user.id);
  return Response.json(l ? summarizeProgress(l) : { tracking: parsed.data.tracking ?? true });
}

/** "Clear my progress": removes every recorded topic and skill and the stored level. */
export async function DELETE() {
  const user = await apiUser();
  if (!user) return Response.json(NEEDS_SIGN_IN, { status: 401 });
  const removed = await clearLearning(user.id);
  return Response.json({ cleared: removed });
}
