import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { createOrchestrator } from "@/lib/ai";
import { usableModels } from "@/lib/ai/config";
import { clientKey, rateLimit, tooMany } from "@/lib/security/ratelimit";

export const maxDuration = 60;

const Body = z.object({
  message: z.string().trim().min(1).max(8000),
  mode: z.enum(["tutor", "stem", "research", "project", "travel", "knowledge", "coach"]).optional(),
  documentIds: z.array(z.string().max(40)).max(10).optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(10).optional(),
});

export async function POST(req: Request) {
  const user = await apiUser();
  const rl = rateLimit(`chat:${clientKey(req, user?.id)}`, user ? 20 : 6, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request", details: parsed.error.issues.map((i) => i.message) }, { status: 400 });
  if (usableModels().length === 0) return Response.json({ error: "AI is not configured on this server yet." }, { status: 503 });

  const { message, mode, documentIds, history } = parsed.data;
  const result = await createOrchestrator().handle({
    message,
    userId: user?.id ?? null,
    documentIds: user ? documentIds : undefined, // documents are private: anonymous users can never reference them
    forceAgent: mode,
    history,
  });
  return Response.json({
    answer: result.answer,
    status: result.status,
    task: result.classification.task,
    agent: result.classification.agent,
    sources: result.sources,
    verification: result.verification,
  }, { status: result.status === "FAILED" ? 503 : 200 });
}
