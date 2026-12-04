import type { LessonState, LevelId, LevelSource, PendingQuestion, SubjectId } from "./types";
import { newStats } from "./types";

const SUBJECTS: SubjectId[] = ["mathematics", "physics", "chemistry", "biology", "geography", "computer_science", "english", "general"];
const LEVELS: LevelId[] = ["beginner", "elementary", "intermediate", "advanced", "exam"];
const SOURCES: LevelSource[] = ["stated", "inferred", "assumed", "profile"];
const num = (v: unknown, d = 0) => (typeof v === "number" && Number.isFinite(v) ? v : d);
const strs = (v: unknown, max = 12) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 300)).slice(0, max) : []);

/** Defensive parse of stored lesson JSON. Anything malformed means "no lesson": the next message simply starts fresh. */
export function parseLessonState(raw: unknown): LessonState | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, any>;
  if (r.v !== 1 || !SUBJECTS.includes(r.subject) || !LEVELS.includes(r.level) || typeof r.topic !== "string") return null;
  let pending: PendingQuestion | undefined;
  const p = r.pending;
  if (p && typeof p === "object" && ["mcq", "numeric", "text"].includes(p.kind) && typeof p.prompt === "string" && strs(p.answer).length) {
    pending = { kind: p.kind, prompt: p.prompt.slice(0, 600), options: Array.isArray(p.options) ? strs(p.options, 8) : undefined, answer: strs(p.answer), skill: typeof p.skill === "string" ? p.skill.slice(0, 120) : "this topic", diagnoses: Array.isArray(p.diagnoses) ? strs(p.diagnoses, 8) : undefined, hintsGiven: num(p.hintsGiven), verified: p.verified === true };
  }
  const s = r.stats ?? {};
  const missed: Record<string, number> = {};
  if (s.missed && typeof s.missed === "object") for (const [k, v] of Object.entries(s.missed).slice(0, 30)) missed[k.slice(0, 120)] = num(v);
  return {
    v: 1, subject: r.subject, topic: r.topic.slice(0, 120), level: r.level, levelSource: SOURCES.includes(r.levelSource) ? r.levelSource : "assumed",
    examBody: ["WAEC", "NECO", "JAMB", "NOUN", "NERDC"].includes(r.examBody) ? r.examBody : undefined,
    courseCode: typeof r.courseCode === "string" ? r.courseCode.slice(0, 12) : undefined,
    stage: ["teaching", "awaiting_answer", "summary"].includes(r.stage) ? r.stage : "teaching",
    pending, stats: { ...newStats(), asked: num(s.asked), correct: num(s.correct), wrongInRow: num(s.wrongInRow), correctInRow: num(s.correctInRow), confused: num(s.confused), missed },
    bankIndex: Math.max(0, Math.floor(num(r.bankIndex))),
  };
}
