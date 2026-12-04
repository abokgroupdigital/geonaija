import { z } from "zod";
import { resolveOwner } from "@/lib/si/owner";
import { deleteConversation, getConversation, renameConversation } from "@/lib/si/conversations";
import { clientKey, rateLimit, tooMany } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";
type Ctx = { params: Promise<{ id: string }> };
const ID = /^[a-z0-9]{20,36}$/i;
const notFound = () => Response.json({ error: "Conversation not found" }, { status: 404 }); // same answer for "missing" and "not yours"

export async function GET(_req: Request, { params }: Ctx) {
  const { id } = await params;
  const owner = await resolveOwner();
  if (!owner.ownerKey || !ID.test(id)) return notFound();
  const found = await getConversation(owner.ownerKey, id);
  return found ? Response.json(found) : notFound();
}

export async function PATCH(req: Request, { params }: Ctx) {
  const { id } = await params;
  const owner = await resolveOwner();
  if (!owner.ownerKey || !ID.test(id)) return notFound();
  const rl = rateLimit(`si-conv:${clientKey(req, owner.userId)}`, 30, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  const parsed = z.object({ title: z.string().trim().min(1).max(80) }).safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "A title of 1–80 characters is required." }, { status: 400 });
  const c = await renameConversation(owner.ownerKey, id, parsed.data.title);
  return c ? Response.json({ conversation: c }) : notFound();
}

export async function DELETE(req: Request, { params }: Ctx) {
  const { id } = await params;
  const owner = await resolveOwner();
  if (!owner.ownerKey || !ID.test(id)) return notFound();
  const rl = rateLimit(`si-conv:${clientKey(req, owner.userId)}`, 30, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  return (await deleteConversation(owner.ownerKey, id)) ? Response.json({ ok: true }) : notFound();
}
