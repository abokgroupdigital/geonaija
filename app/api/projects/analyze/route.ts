import { apiUser } from "@/lib/auth";
import { extractPages } from "@/lib/rag/ingest";
import { extractHardLimits } from "@/lib/projects/analyze";
import { createOrchestrator } from "@/lib/si";
import { usableModels } from "@/lib/si/config";
import { rateLimit, tooMany } from "@/lib/security/ratelimit";
import { validateUpload } from "@/lib/security/upload";

export const maxDuration = 60;

/** Upload lecturer instructions → deterministic limits + an SI requirements analysis (the student reviews before anything is generated). */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const rl = rateLimit(`analyze:${user.id}`, 10, 60 * 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);

  const file = (await req.formData().catch(() => null))?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Attach a file in the 'file' field" }, { status: 400 });
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateUpload(file.name, bytes);
  if (!check.ok || !check.kind) return Response.json({ error: check.error }, { status: 400 });

  const pages = await extractPages(check.kind, bytes).catch(() => []);
  const text = pages.map((p) => p.text).join("\n\n").slice(0, 20_000);
  if (!text.trim()) return Response.json({ error: "No readable text found in this file." }, { status: 422 });

  const limits = extractHardLimits(text);
  let analysis: string | null = null;
  if (usableModels().length) {
    const r = await createOrchestrator().handle({ forceAgent: "project", userId: user.id, message: `Analyse these lecturer instructions. List: the assignment, required sections, objectives, academic level, referencing requirements, page/slide limits, and anything ambiguous I should ask my lecturer. Do not write the project yet.\n\nINSTRUCTIONS:\n${text}` });
    analysis = r.status === "FAILED" ? null : r.answer;
  }
  return Response.json({ limits, analysis, characters: text.length });
}
