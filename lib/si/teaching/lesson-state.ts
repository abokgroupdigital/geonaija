import { z } from "zod";
import { LEVELS, SUBJECTS, emptyLesson, type Level, type LessonState, type PendingQuestion, type Subject } from "./types";

/** What the model reports at the end of each reply, inside <lesson_state>…</lesson_state>. Lenient on purpose: bad fields are dropped, not fatal. */
const Reported = z.object({
  subject: z.string().optional(),
  topic: z.string().max(120).optional(),
  level: z.string().nullish(),
  pending: z.object({
    kind: z.enum(["mcq", "numeric", "short"]).catch("short"),
    prompt: z.string().max(600),
    options: z.array(z.string().max(200)).max(6).optional(),
    answer: z.union([z.string(), z.number()]).transform(String),
  }).nullish(),
  evaluation: z.object({ correct: z.boolean().optional(), misconception: z.string().max(160).nullish() }).nullish(),
  visual: z.object({ kind: z.literal("parabola"), a: z.number(), b: z.number(), c: z.number() }).nullish(),
  covered: z.array(z.string().max(80)).max(20).optional(),
  done: z.boolean().optional(),
});
export type Reported = z.infer<typeof Reported>;

const TAG = /<lesson_state>([\s\S]*?)<\/lesson_state>/gi;
const OPEN_TAIL = /<lesson_state>[\s\S]*$/i; // a reply cut off in the middle of the block

/** Splits a model reply into the text the student sees and the (optional) state it reported. The block is ALWAYS removed from the text. */
export function extractLessonState(text: string): { visible: string; reported: Reported | null; found: boolean } {
  let reported: Reported | null = null;
  let found = false;
  const matches = [...text.matchAll(TAG)];
  for (const m of matches.reverse()) {
    found = true;
    try {
      const raw = m[1].trim().replace(/^```(?:json)?\s*|\s*```$/g, "");
      const parsed = Reported.safeParse(JSON.parse(raw));
      if (parsed.success) { reported = parsed.data; break; }
    } catch { /* try the previous block */ }
  }
  const visible = text.replace(TAG, "").replace(OPEN_TAIL, (m) => { found = found || /<lesson_state>/i.test(m); return ""; }).replace(/\n{3,}/g, "\n\n").trim();
  return { visible, reported, found };
}

const asSubject = (s?: string): Subject | null => { const v = s?.toLowerCase().replace(/[\s-]+/g, "_"); return (SUBJECTS as readonly string[]).includes(v ?? "") ? (v as Subject) : null; };
const asLevel = (s?: string | null): Level | null => { const v = s?.toLowerCase(); return (LEVELS as readonly string[]).includes(v ?? "") ? (v as Level) : null; };
const uniq = (xs: string[], max: number) => [...new Set(xs.map((x) => x.trim()).filter(Boolean))].slice(-max);

/**
 * Applies a turn to the lesson. The CODE decides the counters; the model only supplies the new question and its own reading of the student's answer.
 * `verdict` comes from deterministic checking when possible (see answers.ts) and overrides the model's evaluation.
 */
export function applyTurn(prev: LessonState | null, base: LessonState, reported: Reported | null, turn: { intent: string; verdict: "correct" | "partial" | "incorrect" | "unknown" | null }): { lesson: LessonState; evaluation: { correct: boolean; misconception: string | null } | null } {
  const start = turn.intent === "start" || turn.intent === "switch" || !prev ? base : prev;
  const lesson: LessonState = { ...start, covered: [...start.covered], misconceptions: [...start.misconceptions] };
  if (reported) {
    const s = asSubject(reported.subject); if (s && (turn.intent === "start" || turn.intent === "switch" || !prev)) lesson.subject = s;
    if (reported.topic && (turn.intent === "start" || turn.intent === "switch" || !prev || !lesson.topic)) lesson.topic = reported.topic.trim();
    const lv = asLevel(reported.level); if (lv && lesson.levelSource !== "stated") { lesson.level = lv; lesson.levelSource = "inferred"; }
    if (reported.covered?.length) lesson.covered = uniq([...lesson.covered, ...reported.covered], 20);
    if (typeof reported.done === "boolean") lesson.done = reported.done;
  }

  let evaluation: { correct: boolean; misconception: string | null } | null = null;
  const answered = turn.intent === "answer" && Boolean(prev?.pending);
  if (answered) {
    const known = turn.verdict && turn.verdict !== "unknown" ? turn.verdict : null;
    const modelSays = reported?.evaluation?.correct;
    const correct = known ? known === "correct" : modelSays === true;
    const decided = known !== null || typeof modelSays === "boolean";
    if (decided) {
      const misconception = !correct ? (reported?.evaluation?.misconception?.trim() || null) : null;
      evaluation = { correct, misconception };
      if (correct) { lesson.rightStreak = prev!.rightStreak + 1; lesson.wrongStreak = 0; }
      else { lesson.wrongStreak = prev!.wrongStreak + 1; lesson.rightStreak = 0; if (misconception) lesson.misconceptions = uniq([...lesson.misconceptions, misconception], 8); }
    }
  }
  if (turn.intent === "confused") lesson.confused = (prev?.confused ?? 0) + 1;

  // The new pending question (or none). A question the student has not answered yet keeps its try count.
  if (reported?.pending) {
    const p = reported.pending;
    const same = prev?.pending && prev.pending.prompt === p.prompt;
    lesson.pending = { kind: p.kind, prompt: p.prompt, options: p.options, answer: p.answer, tries: same ? prev!.pending!.tries + (answered ? 1 : 0) : 0 } satisfies PendingQuestion;
  } else if (reported && reported.pending === null) lesson.pending = null;
  else if (answered && evaluation) lesson.pending = null; // the model forgot the block: do not leave a stale, already-answered question behind
  else if (!reported) lesson.pending = start.pending; // no block at all: keep what we knew
  return { lesson, evaluation };
}

/** Defensive parse of a lesson stored in the database. Anything malformed is dropped (the conversation just continues without state). */
export function parseStoredLesson(raw: unknown): LessonState | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const subject = asSubject(typeof r.subject === "string" ? r.subject : undefined);
  if (r.v !== 1 || !subject || typeof r.topic !== "string") return null;
  const base = emptyLesson(subject, r.topic.slice(0, 120), asLevel(r.level as string), r.levelSource === "stated" || r.levelSource === "inferred" ? r.levelSource : null);
  const num = (v: unknown) => (typeof v === "number" && v >= 0 && v < 1000 ? Math.floor(v) : 0);
  const arr = (v: unknown, max: number) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").map((x) => x.slice(0, 160)).slice(-max) : []);
  const p = r.pending as Record<string, unknown> | null;
  const pending: PendingQuestion | null = p && typeof p.prompt === "string" && typeof p.answer === "string"
    ? { kind: p.kind === "mcq" || p.kind === "numeric" ? p.kind : "short", prompt: p.prompt.slice(0, 600), options: Array.isArray(p.options) ? p.options.filter((o): o is string => typeof o === "string").slice(0, 6) : undefined, answer: p.answer.slice(0, 200), tries: num(p.tries) }
    : null;
  return { ...base, pending, wrongStreak: num(r.wrongStreak), rightStreak: num(r.rightStreak), confused: num(r.confused), covered: arr(r.covered, 20), misconceptions: arr(r.misconceptions, 8), exam: typeof r.exam === "string" ? r.exam.slice(0, 80) : null, done: r.done === true };
}
