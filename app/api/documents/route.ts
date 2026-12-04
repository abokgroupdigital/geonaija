import prisma from "@/lib/prisma";
import { apiUser } from "@/lib/auth";
import { ingestUpload } from "@/lib/rag/ingest";
import { rateLimit, tooMany } from "@/lib/security/ratelimit";
import { MAX_UPLOAD_BYTES, safeFilename, validateUpload } from "@/lib/security/upload";

export const maxDuration = 60;

export async function GET() {
  const user = await apiUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const docs = await prisma.knowledgeDocument.findMany({ where: { ownerId: user.id }, orderBy: { createdAt: "desc" }, select: { id: true, title: true, mimeType: true, sizeBytes: true, createdAt: true, _count: { select: { chunks: true } } } });
  return Response.json({ documents: docs });
}

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const rl = rateLimit(`upload:${user.id}`, 10, 60 * 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  if (Number(req.headers.get("content-length") ?? 0) > MAX_UPLOAD_BYTES + 100_000) return Response.json({ error: "File too large" }, { status: 413 });

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return Response.json({ error: "Attach a file in the 'file' field" }, { status: 400 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateUpload(file.name, bytes);
  if (!check.ok || !check.kind) return Response.json({ error: check.error }, { status: 400 });
  try {
    const doc = await ingestUpload(user.id, safeFilename(file.name), check.kind, bytes);
    return Response.json({ document: doc }, { status: 201 });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not process the file" }, { status: 422 });
  }
}
