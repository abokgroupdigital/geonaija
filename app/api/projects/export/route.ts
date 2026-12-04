import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { rateLimit, clientKey, tooMany } from "@/lib/security/ratelimit";
import { ProjectSpecSchema, safeFileBase } from "@/lib/projects/schema";
import { buildPptx } from "@/lib/projects/pptx";
import { buildPdf } from "@/lib/projects/pdf";
import { buildDocx } from "@/lib/projects/docx";

export const maxDuration = 60;

const Body = z.object({ format: z.enum(["pptx", "pdf", "docx"]), project: ProjectSpecSchema });
const MIME = { pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document" } as const;

export async function POST(req: Request) {
  const user = await apiUser();
  const rl = rateLimit(`export:${clientKey(req, user?.id)}`, user ? 20 : 5, 60 * 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid project", details: parsed.error.issues.slice(0, 8).map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 400 });

  const { format, project } = parsed.data;
  const buf = format === "pptx" ? await buildPptx(project) : format === "pdf" ? await buildPdf(project) : await buildDocx(project);
  return new Response(new Uint8Array(buf), { headers: { "content-type": MIME[format], "content-disposition": `attachment; filename="${safeFileBase(project.title)}.${format}"`, "cache-control": "no-store" } });
}
