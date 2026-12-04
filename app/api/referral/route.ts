import prisma from "@/lib/prisma";
import { clientKey, rateLimit, tooMany } from "@/lib/security/ratelimit";
import { z } from "zod";

const Body = z.object({ ambassadorCode: z.string().regex(/^[A-Za-z0-9_-]{3,40}$/), targetPath: z.string().max(200).startsWith("/").default("/") });

export async function POST(req: Request) {
  const rl = rateLimit(`ref:${clientKey(req)}`, 10, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid referral" }, { status: 400 });
  try {
    await prisma.referral.create({ data: parsed.data });
  } catch {
    /* tracking must never break the page */
  }
  return Response.json({ ok: true });
}
