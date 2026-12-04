import { z } from "zod";
import prisma from "@/lib/prisma";
import { apiUser } from "@/lib/auth";
import { EMPTY_MASTERY, updateMastery } from "@/lib/education/mastery";

const Body = z.object({ subject: z.string().trim().min(1).max(120), topic: z.string().trim().min(1).max(160), correct: z.number().int().min(0).max(500), total: z.number().int().min(1).max(500) }).refine((b) => b.correct <= b.total, "correct cannot exceed total");

export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request" }, { status: 400 });
  const { subject, topic, correct, total } = parsed.data;

  const where = { userId_subject_topic: { userId: user.id, subject, topic } };
  const prev = await prisma.masteryRecord.findUnique({ where });
  const next = updateMastery(prev ?? EMPTY_MASTERY, { correct, total });
  const { level, ...data } = next;
  await prisma.masteryRecord.upsert({ where, update: data, create: { userId: user.id, subject, topic, ...data } });
  return Response.json({ mastery: Math.round(next.mastery * 100) / 100, level, nextReviewAt: next.nextReviewAt });
}

export async function GET() {
  const user = await apiUser();
  if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
  const records = await prisma.masteryRecord.findMany({ where: { userId: user.id }, orderBy: { mastery: "asc" }, take: 200 });
  return Response.json({ records });
}
