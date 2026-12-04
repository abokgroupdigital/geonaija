/**
 * Teaching engine against a REAL PostgreSQL database (learning memory, privacy controls, lesson persistence).
 * Skipped unless DATABASE_URL points at a database whose name contains "test".
 */
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { AIRouter } from "@/lib/si/router";
import { Orchestrator } from "@/lib/si/orchestrator";
import type { AIModelConfig } from "@/lib/si/types";
import type { LessonState } from "@/lib/si/teaching/types";

const dbName = (() => { try { return new URL(process.env.DATABASE_URL ?? "").pathname.replace("/", ""); } catch { return ""; } })();
const HAS_DB = Boolean(process.env.DATABASE_URL) && (/test/i.test(dbName) || process.env.ALLOW_DESTRUCTIVE_TESTS === "1");
const t = HAS_DB ? test : test.skip;

let prisma: typeof import("@/lib/prisma").default;
let progress: typeof import("@/lib/si/teaching/progress");
let convs: typeof import("@/lib/si/conversations");
let planTurn: typeof import("@/lib/si/teaching/engine").planTurn;
let USER = ""; let OTHER = "";

before(async () => {
  if (!HAS_DB) return;
  prisma = (await import("@/lib/prisma")).default; progress = await import("@/lib/si/teaching/progress"); convs = await import("@/lib/si/conversations"); planTurn = (await import("@/lib/si/teaching/engine")).planTurn;
});
after(async () => { if (HAS_DB) await prisma.$disconnect(); });
beforeEach(async () => {
  if (!HAS_DB) return;
  await prisma.$executeRawUnsafe('TRUNCATE mastery_records, learning_profiles, si_messages, si_conversations, profiles RESTART IDENTITY CASCADE');
  USER = (await prisma.profile.create({ data: { clerkId: "c1", email: "a@test.dev" } })).id;
  OTHER = (await prisma.profile.create({ data: { clerkId: "c2", email: "b@test.dev" } })).id;
});

const ev = (correct: boolean, skill = "calculate the discriminant") => ({ subject: "Mathematics", topic: "Quadratic equations", skill, correct });

t("learning memory: graded answers update a topic row AND a skill row; repeated misses surface as weak skills and revision", async () => {
  await progress.recordEvents(USER, [ev(false), ev(false), ev(false), ev(true, "identify the coefficient b")]);
  const rows = await prisma.masteryRecord.findMany({ where: { userId: USER }, orderBy: { topic: "asc" } });
  assert.deepEqual(rows.map((r) => r.topic), ["Quadratic equations", "Quadratic equations › calculate the discriminant", "Quadratic equations › identify the coefficient b"]);
  const topic = rows.find((r) => r.topic === "Quadratic equations")!; assert.equal(topic.attempts, 4); assert.equal(topic.correct, 1);
  const l = (await progress.loadLearner(USER))!; assert.equal(l.tracking, true);
  const view = progress.summarizeProgress(l);
  assert.deepEqual(view.revision, ["Quadratic equations"], "low mastery with 2+ attempts is flagged for revision");
  assert.deepEqual(view.weakSkills, ["Quadratic equations: calculate the discriminant"]);
  assert.deepEqual(view.completed, []);
  assert.equal(view.topics[0].topic, "Quadratic equations");
});

t("learning memory: mastered topics are reported as completed", async () => {
  await progress.recordEvents(USER, Array.from({ length: 8 }, () => ev(true)));
  const v = progress.summarizeProgress((await progress.loadLearner(USER))!);
  assert.deepEqual(v.completed, ["Quadratic equations"]); assert.deepEqual(v.revision, []);
});

t("PRIVACY: with tracking switched off nothing is recorded; clearing deletes everything; other students are untouched", async () => {
  await progress.recordEvents(OTHER, [ev(true)]);
  await progress.setLearning(USER, { trackProgress: false });
  await progress.recordEvents(USER, [ev(true), ev(false)]);
  assert.equal(await prisma.masteryRecord.count({ where: { userId: USER } }), 0, "off means off");
  await progress.setLearning(USER, { trackProgress: true, level: "intermediate" });
  await progress.recordEvents(USER, [ev(true)]);
  assert.ok(await prisma.masteryRecord.count({ where: { userId: USER } }) >= 2);
  assert.equal((await progress.loadLearner(USER))!.level, "intermediate");
  const removed = await progress.clearLearning(USER);
  assert.ok(removed >= 2); assert.equal(await prisma.masteryRecord.count({ where: { userId: USER } }), 0);
  assert.equal((await progress.loadLearner(USER))!.level, undefined, "stored level cleared too");
  assert.equal(await prisma.masteryRecord.count({ where: { userId: OTHER } }), 2, "another student's progress is never touched");
});

t("learning memory never breaks a lesson: a bad write is swallowed", async () => {
  await assert.doesNotReject(progress.recordEvents("no-such-user", [ev(true)]));
});

t("a returning student's record shapes the next lesson (refresher of the weak skill), silently", async () => {
  await progress.recordEvents(USER, [ev(false), ev(false), ev(false)]);
  const learner = (await progress.loadLearner(USER))!;
  const plan = planTurn({ message: "Teach me quadratic equations", lesson: null, learner, syllabusChecked: false, baseSystem: "BASE" });
  assert.match(plan.directive, /Learner record \(private/); assert.match(plan.directive, /often missed: calculate the discriminant/); assert.match(plan.directive, /never recite it/);
  const none = planTurn({ message: "Teach me quadratic equations", lesson: null, learner: { ...learner, tracking: false }, syllabusChecked: false, baseSystem: "BASE" });
  assert.doesNotMatch(none.directive, /Learner record/, "tracking off: the stored record is not used");
  const saved = planTurn({ message: "Teach me quadratic equations", lesson: null, learner: { tracking: true, due: [] }, syllabusChecked: false, baseSystem: "BASE" });
  assert.doesNotMatch(saved.directive, /Learner record/);
});

t("a saved level is used when the student states none, and a stated level still wins", async () => {
  await progress.setLearning(USER, { level: "advanced" });
  const learner = (await progress.loadLearner(USER))!;
  assert.equal(planTurn({ message: "Teach me quadratic equations", lesson: null, learner, syllabusChecked: false, baseSystem: "B" }).state.level, "advanced");
  assert.equal(planTurn({ message: "Teach me quadratic equations from scratch", lesson: null, learner, syllabusChecked: false, baseSystem: "B" }).state.level, "beginner");
});

t("lesson persistence: the lesson survives in the conversation (anonymous or signed in), but reading the conversation never exposes the key", async () => {
  const lesson: LessonState = { v: 1, subject: "mathematics", topic: "Quadratic equations", level: "beginner", levelSource: "assumed", stage: "awaiting_answer", bankIndex: 0, stats: { asked: 0, correct: 0, wrongInRow: 0, correctInRow: 0, confused: 0, missed: {} },
    pending: { kind: "mcq", prompt: "In 3x² + 7x + 4 = 0, what is the value of b?", options: ["3", "7", "4", "-7"], answer: ["B"], skill: "identify the coefficient b", hintsGiven: 0, verified: true } };
  const owner = "a:test-owner-123456789012345678901234";
  const saved = await convs.saveTurn(owner, { activity: "learn", title: "Quadratic equations" }, { user: { content: "Teach me quadratic equations." }, assistant: { content: "intro … Your turn", blocks: { task: "TUTORING", lesson, choices: ["A", "B", "C", "D"] } } });
  const loaded = await convs.loadLessonState(owner, saved.conversation.id);
  assert.equal(loaded!.pending!.answer[0], "B"); assert.equal(loaded!.stage, "awaiting_answer");
  assert.equal(await convs.loadLessonState("a:someone-else-123456789012345678901234", saved.conversation.id), null, "another browser cannot read or continue this lesson");
  const view = await convs.getConversation(owner, saved.conversation.id);
  assert.doesNotMatch(JSON.stringify(view), /"answer"|"pending"|"lesson"|diagnoses/);
  assert.deepEqual(view!.messages[1].blocks!.choices, ["A", "B", "C", "D"]);
  assert.doesNotMatch(JSON.stringify(saved), /"answer"|"pending"|"lesson"/);
  assert.equal(await convs.loadLessonState(owner, "missing"), null);
});

t("end to end with the real database: lesson → answers → progress recorded for the signed-in student only", async () => {
  const M = (slot: 1 | 2 | 3): AIModelConfig => ({ slot, provider: "openai", name: `m${slot}` });
  const router = new AIRouter({ models: [M(1), M(2), M(3)], getProvider: (id) => ({ id, async generate() { return { text: "Here is the idea. Your turn.", inputTokens: 1, outputTokens: 1 }; } }) });
  const o = new Orchestrator({ router, retrieve: async () => [], log: async () => {}, learner: { load: progress.loadLearner, record: progress.recordEvents } });
  let lesson: LessonState | null = null; const history: { role: "user" | "assistant"; content: string }[] = [];
  const say = async (message: string, userId: string | null) => { const r = await o.handle({ message, userId, activity: "learn", history, lesson }); lesson = (r.blocks.lesson as LessonState) ?? lesson; return r; };
  await say("Teach me quadratic equations.", USER);
  const right = lesson!.pending!.answer[0]; await say(right, USER);
  const wrong = "ABCD"["ABCD".indexOf(lesson!.pending!.answer[0]) === 0 ? 1 : 0]; await say(wrong, USER);
  const rows = await prisma.masteryRecord.findMany({ where: { userId: USER } });
  const topic = rows.find((r) => r.topic === "Quadratic equations")!; assert.equal(topic.attempts, 2); assert.equal(topic.correct, 1);
  assert.ok(rows.some((r) => r.topic === "Quadratic equations › identify the coefficient b"));
  // an anonymous student gets the same lesson but nothing is stored
  lesson = null; await say("Teach me quadratic equations.", null); await say(lesson!.pending!.answer[0], null);
  assert.equal(await prisma.masteryRecord.count(), rows.length, "no rows were written for the anonymous student");
});
