import prisma from "@/lib/prisma";
import { EMPTY_MASTERY, masteryLevel, updateMastery } from "@/lib/education/mastery";
import type { LearnerSummary, LearningEvent } from "./engine";
import type { LevelId } from "./types";

/**
 * Student learning memory. Reuses the existing `MasteryRecord` (one row per user + subject + topic) and `LearningProfile`:
 *  - a topic row   : subject "Mathematics",  topic "Quadratic equations"
 *  - a skill row   : subject "Mathematics",  topic "Quadratic equations › calculate the discriminant"   (what the student keeps missing)
 * Only signed-in students are recorded (the table is keyed to a Profile), and only while LearningProfile.trackProgress is on.
 * Anonymous learners still get the full lesson flow; it just is not remembered after the conversation.
 */
export const SKILL_SEP = " › ";
const LEVELS: LevelId[] = ["beginner", "elementary", "intermediate", "advanced", "exam"];

export interface TopicRow { subject: string; topic: string; mastery: number; attempts: number; correct: number; label: string; lastPracticedAt: Date | null; nextReviewAt: Date | null }
export interface FullLearner extends LearnerSummary { rows: TopicRow[]; skills: TopicRow[] }

type Row = { subject: string; topic: string; mastery: number; attempts: number; correct: number; lastPracticedAt: Date | null; nextReviewAt: Date | null };
const view = (r: Row): TopicRow => ({ ...r, label: masteryLevel(r.mastery).toLowerCase() });

export async function loadLearner(userId: string): Promise<FullLearner | null> {
  const [profile, recs] = await Promise.all([
    prisma.learningProfile.findUnique({ where: { userId }, select: { level: true, trackProgress: true } }),
    prisma.masteryRecord.findMany({ where: { userId }, orderBy: { updatedAt: "desc" }, take: 300 }),
  ]);
  const tracking = profile?.trackProgress ?? true;
  const lvl = profile?.level && (LEVELS as string[]).includes(profile.level) ? (profile.level as LevelId) : undefined;
  const all = recs.map(view);
  const out: FullLearner = { tracking, level: lvl, rows: all.filter((r) => !r.topic.includes(SKILL_SEP)), skills: all.filter((r) => r.topic.includes(SKILL_SEP)), due: [] };
  out.due = dueTopics(out.rows);
  out.topicView = (subject, topic) => topicView(out, subject, topic);
  return out;
}

const isDue = (r: TopicRow, now: Date) => r.attempts >= 2 && ((r.nextReviewAt && r.nextReviewAt <= now) || r.mastery < 0.5) && r.mastery < 0.85;

export function dueTopics(rows: TopicRow[], now = new Date()): string[] {
  return rows.filter((r) => isDue(r, now)).sort((a, b) => a.mastery - b.mastery).slice(0, 5).map((r) => r.topic);
}

/** What the tutor may know about THIS topic: how well it went before and which skills were missed. */
export function topicView(l: FullLearner | LearnerSummary | null | undefined, subject: string, topic: string): LearnerSummary["thisTopic"] {
  const full = l as FullLearner | null | undefined;
  if (!full?.rows) return undefined;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  const row = full.rows.find((r) => r.subject === subject && (norm(r.topic) === norm(topic) || norm(r.topic).includes(norm(topic)) || norm(topic).includes(norm(r.topic))));
  if (!row) return undefined;
  const weak = full.skills.filter((s) => s.subject === subject && s.topic.startsWith(`${row.topic}${SKILL_SEP}`) && s.mastery < 0.5 && s.attempts >= 2).map((s) => s.topic.slice(row.topic.length + SKILL_SEP.length)).slice(0, 3);
  return { mastery: row.mastery, attempts: row.attempts, correct: row.correct, label: row.label, weakSkills: weak };
}

/** Writes graded answers. Never throws: learning memory must not be able to break a lesson. */
export async function recordEvents(userId: string, events: LearningEvent[]): Promise<void> {
  if (!events.length) return;
  try {
    const profile = await prisma.learningProfile.findUnique({ where: { userId }, select: { trackProgress: true } });
    if (profile && profile.trackProgress === false) return;
    for (const e of events) {
      for (const topic of [e.topic.slice(0, 120), `${e.topic.slice(0, 80)}${SKILL_SEP}${e.skill.slice(0, 60)}`]) {
        const where = { userId_subject_topic: { userId, subject: e.subject.slice(0, 120), topic } };
        const prev = await prisma.masteryRecord.findUnique({ where });
        const { level: _level, ...next } = updateMastery(prev ?? EMPTY_MASTERY, { correct: e.correct ? 1 : 0, total: 1 });
        await prisma.masteryRecord.upsert({ where, update: next, create: { userId, subject: e.subject.slice(0, 120), topic, ...next } });
      }
    }
  } catch (err) {
    console.warn("[GeoNaija SI] could not record learning progress:", err instanceof Error ? err.message : err);
  }
}

export async function setLearning(userId: string, patch: { trackProgress?: boolean; level?: string | null }) {
  const data: { trackProgress?: boolean; level?: string | null } = {};
  if (typeof patch.trackProgress === "boolean") data.trackProgress = patch.trackProgress;
  if (patch.level === null || (typeof patch.level === "string" && (LEVELS as string[]).includes(patch.level))) data.level = patch.level;
  return prisma.learningProfile.upsert({ where: { userId }, update: data, create: { userId, ...data } });
}

/** Deletes everything the tutor recorded about this student. */
export async function clearLearning(userId: string): Promise<number> {
  const r = await prisma.masteryRecord.deleteMany({ where: { userId } });
  await prisma.learningProfile.updateMany({ where: { userId }, data: { level: null } });
  return r.count;
}

export interface ProgressView {
  tracking: boolean; level: LevelId | null;
  topics: { subject: string; topic: string; percent: number; label: string; attempts: number; correct: number; due: boolean }[];
  completed: string[]; revision: string[]; weakSkills: string[];
}
export function summarizeProgress(l: FullLearner, now = new Date()): ProgressView {
  const topics = [...l.rows].sort((a, b) => (b.lastPracticedAt?.getTime() ?? 0) - (a.lastPracticedAt?.getTime() ?? 0)).slice(0, 20)
    .map((r) => ({ subject: r.subject, topic: r.topic, percent: Math.round(r.mastery * 100), label: r.label, attempts: r.attempts, correct: r.correct, due: Boolean(r.nextReviewAt && r.nextReviewAt <= now) }));
  return {
    tracking: l.tracking, level: l.level ?? null, topics,
    completed: l.rows.filter((r) => r.mastery >= 0.85 && r.attempts >= 3).map((r) => r.topic).slice(0, 10),
    revision: dueTopics(l.rows, now),
    weakSkills: l.skills.filter((s) => s.mastery < 0.5 && s.attempts >= 2).sort((a, b) => a.mastery - b.mastery).slice(0, 6).map((s) => s.topic.replace(SKILL_SEP, ": ")),
  };
}

/**
 * What the student's own progress panel (app/si/ProgressPanel.tsx, served by /api/learning/progress) shows.
 * Built from the same stored rows as `summarizeProgress` (which feeds /api/si/learning), grouped for display.
 * While tracking is off nothing stored is used, so every list is empty.
 */
export interface ProgressSummary {
  trackProgress: boolean; level: string | null;
  current: { subject: string; topic: string } | null;
  completed: { subject: string; topic: string }[];
  revision: { subject: string; topic: string; why: string }[];
  misunderstood: { subject: string; topic: string; notes: string[] }[];
  scores: { subject: string; topic: string; percent: number; correct: number; attempts: number }[];
}

export async function getSummary(userId: string, now = new Date()): Promise<ProgressSummary> {
  const l = await loadLearner(userId);
  const empty: ProgressSummary = { trackProgress: l?.tracking ?? true, level: l?.level ?? null, current: null, completed: [], revision: [], misunderstood: [], scores: [] };
  if (!l || !l.tracking) return empty;

  const recent = [...l.rows].sort((a, b) => (b.lastPracticedAt?.getTime() ?? 0) - (a.lastPracticedAt?.getTime() ?? 0));
  const groups = new Map<string, { subject: string; topic: string; notes: string[] }>();
  for (const sk of l.skills.filter((x) => x.mastery < 0.5 && x.attempts >= 2).sort((a, b) => a.mastery - b.mastery)) {
    const at = sk.topic.indexOf(SKILL_SEP);
    const topic = sk.topic.slice(0, at), note = sk.topic.slice(at + SKILL_SEP.length);
    const g = groups.get(`${sk.subject}|${topic}`) ?? { subject: sk.subject, topic, notes: [] };
    if (g.notes.length < 3) g.notes.push(note);
    groups.set(`${sk.subject}|${topic}`, g);
  }
  return {
    ...empty,
    current: recent[0] ? { subject: recent[0].subject, topic: recent[0].topic } : null,
    completed: l.rows.filter((r) => r.mastery >= 0.85 && r.attempts >= 3).slice(0, 10).map((r) => ({ subject: r.subject, topic: r.topic })),
    revision: l.rows.filter((r) => isDue(r, now)).sort((a, b) => a.mastery - b.mastery).slice(0, 5)
      .map((r) => ({ subject: r.subject, topic: r.topic, why: r.mastery < 0.5 ? "needs more practice" : "due for review" })),
    misunderstood: [...groups.values()].slice(0, 5),
    scores: recent.slice(0, 8).map((r) => ({ subject: r.subject, topic: r.topic, percent: Math.round(r.mastery * 100), correct: r.correct, attempts: r.attempts })),
  };
}

/** Switch progress tracking on or off (the student's own setting). Off = nothing new is stored and stored data is not used. */
export async function setTracking(userId: string, trackProgress: boolean): Promise<void> {
  await setLearning(userId, { trackProgress });
}

/** Erase every stored learning record for this student (topics, skills and the stored level). */
export async function eraseProgress(userId: string): Promise<{ records: number }> {
  return { records: await clearLearning(userId) };
}
