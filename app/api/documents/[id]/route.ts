import prisma from "@/lib/prisma";
import { apiUser } from "@/lib/auth";

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const { id } = await ctx.params;
  // Ownership is part of the query: you can only ever delete your own documents.
  const r = await prisma.knowledgeDocument.deleteMany({ where: { id, ownerId: user.id } });
  return r.count ? Response.json({ ok: true }) : Response.json({ error: "Not found" }, { status: 404 });
}
