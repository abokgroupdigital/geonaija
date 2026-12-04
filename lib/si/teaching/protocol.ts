import { z } from "zod";
import { parseFrac } from "./math";
import type { PendingQuestion } from "./types";

/**
 * The model may end a reply with a machine-readable block that GeoNaija removes before the student sees it:
 *   <lesson>{"question":{"kind":"mcq","options":["…","…"],"answer":["B"],"skill":"…"},"verdict":"correct","visual":{"type":"parabola","a":2,"b":5,"c":-3}}</lesson>
 * It carries the answer key for a question the MODEL wrote (banked questions never need it) and a request to draw a graph.
 * Anything malformed is ignored: the lesson simply continues from the visible conversation.
 */
const Question = z.object({
  kind: z.enum(["mcq", "numeric", "text"]),
  prompt: z.string().max(600).optional(),
  options: z.array(z.string().max(200)).min(2).max(8).optional(),
  answer: z.union([z.string().max(300), z.array(z.string().max(300)).max(6)]),
  skill: z.string().max(120).default("this topic"),
});
const Hidden = z.object({
  question: Question.optional(),
  verdict: z.enum(["correct", "wrong", "partial"]).optional(),
  visual: z.object({ type: z.literal("parabola"), a: z.number(), b: z.number(), c: z.number() }).optional(),
  topic: z.string().max(120).optional(),
});
export type HiddenBlock = z.infer<typeof Hidden>;

const TAG = /<lesson>([\s\S]*?)<\/lesson>/i;
const OPEN_TAIL = /<lesson>[\s\S]*$/i; // an unterminated block (output cut off)
const LETTERS = "ABCDEFGH";

export function parseHidden(text: string): { visible: string; hidden: HiddenBlock | null } {
  const m = TAG.exec(text);
  let hidden: HiddenBlock | null = null;
  if (m) {
    try { const j = JSON.parse(m[1].trim().replace(/^```(?:json)?|```$/g, "")); const r = Hidden.safeParse(j); if (r.success) hidden = r.data; } catch { /* ignore */ }
  }
  const visible = text.replace(/<lesson>[\s\S]*?<\/lesson>/gi, "").replace(OPEN_TAIL, "").replace(/\n{3,}/g, "\n\n").trim();
  return { visible, hidden };
}

/** A model-written question becomes a PendingQuestion with a normalised key. Unusable keys become null (nothing is graded). */
export function toPending(q: NonNullable<HiddenBlock["question"]>, visible: string): PendingQuestion | null {
  const answers = (Array.isArray(q.answer) ? q.answer : [q.answer]).map((a) => a.trim()).filter(Boolean);
  if (!answers.length) return null;
  const prompt = (q.prompt ?? "").trim() || lastQuestionLine(visible);
  if (q.kind === "mcq") {
    const options = q.options ?? [];
    if (options.length < 2) return null;
    const a = answers[0];
    const letter = /^[A-Ha-h]$/.test(a) ? a.toUpperCase() : LETTERS[options.findIndex((o) => o.trim().toLowerCase() === a.toLowerCase())];
    if (!letter || LETTERS.indexOf(letter) < 0 || LETTERS.indexOf(letter) >= options.length) return null;
    return { kind: "mcq", prompt, options, answer: [letter], skill: q.skill, hintsGiven: 0, verified: false };
  }
  if (q.kind === "numeric") {
    if (!answers.every((a) => parseFrac(a) != null)) return { kind: "text", prompt, answer: answers, skill: q.skill, hintsGiven: 0, verified: false };
    return { kind: "numeric", prompt, answer: answers, skill: q.skill, hintsGiven: 0, verified: false };
  }
  return { kind: "text", prompt, answer: answers, skill: q.skill, hintsGiven: 0, verified: false };
}

function lastQuestionLine(visible: string): string {
  const lines = visible.split("\n").map((l) => l.trim()).filter(Boolean);
  for (let i = lines.length - 1; i >= 0; i--) if (/\?\s*$/.test(lines[i])) return lines[i].slice(0, 400);
  return lines[lines.length - 1]?.slice(0, 400) ?? "";
}

/** How a banked or model question is shown to the student. The key is never part of this text. */
export function renderQuestion(q: PendingQuestion): string {
  const head = `**Your turn:** ${q.prompt}`;
  if (q.kind === "mcq" && q.options) return `${head}\n\n${q.options.map((o, i) => `**${LETTERS[i]}.** ${o}`).join("\n")}\n\n*Type the letter of your answer (A, B, C…).*`;
  if (q.kind === "numeric") return `${head}\n\n*Type your answer(s) and send it. I will check it.*`;
  return `${head}\n\n*Write your answer in your own words and send it.*`;
}
