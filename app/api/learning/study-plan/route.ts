import { z } from "zod";
import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { apiUser } from "@/lib/auth";
import { generateStudyPlan } from "@/lib/education/studyplan";

const Body = z.object({
  course: z.string().trim().min(1).max(120),
  examDate: z.coerce.date(),
  hoursPerWeek: z.number().positive().max(100),
  currentLevel: z.string().max(60).optional(),
  targetGrade: z.string().max(20).optional(),
  topics: z.array(z.object({ name: z.string().trim().min(1).max(120), mastery: z.number().min(0).max(1).optional() })).min(1).max(60),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request", details: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) }, { status: 400 });
  const user = await apiUser();

  // Blend in the signed-in learner's measured mastery where we have it.
  let topics = parsed.data.topics;
  if (user) {
    const rec = await prisma.masteryRecord.findMany({ where: { userId: user.id, subject: parsed.data.course } });
    const m = new Map(rec.map((r) => [r.topic.toLowerCase(), r.mastery]));
    topics = topics.map((t) => ({ ...t, mastery: t.mastery ?? m.get(t.name.toLowerCase()) }));
  }
  try {
    const plan = generateStudyPlan({ ...parsed.data, topics });
    if (user) await prisma.studyPlan.create({ data: { userId: user.id, course: parsed.data.course, examDate: parsed.data.examDate, currentLevel: parsed.data.currentLevel, targetGrade: parsed.data.targetGrade, hoursPerWeek: parsed.data.hoursPerWeek, plan: plan as unknown as Prisma.InputJsonValue } });
    return Response.json({ plan, saved: Boolean(user), disclaimer: "A plan helps you prepare; it cannot guarantee a particular grade." });
  } catch (e) {
    return Response.json({ error: e instanceof Error ? e.message : "Could not build plan" }, { status: 400 });
  }
}
