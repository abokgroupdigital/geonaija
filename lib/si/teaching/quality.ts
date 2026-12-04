import type { LevelId, TurnKind } from "./types";

/**
 * Cheap, deterministic quality control run on every teaching reply before the student sees it (no AI call).
 * It returns concrete problems; the orchestrator regenerates ONCE with them when there are any.
 */
export interface ReviewInput { text: string; level: LevelId; turn: TurnKind; firstLesson: boolean; expectQuestion: boolean; bankWillAsk: boolean; revealKeys: string[] }

const wordCount = (t: string) => (t.replace(/\$\$[\s\S]*?\$\$|\$[^$]*\$/g, " M ").match(/\S+/g) ?? []).length;
const DISCLAIMER = /could not independently confirm|cannot (?:independently )?(?:verify|confirm) this|double-?check (?:it )?against your textbook|as an ai\b|i(?:'m| am) just an ai/i;
const REVEAL = /\b(?:the )?(?:correct |right )?answer (?:is|=|:)|\banswer\s*[:=]|\(answer\b|solution\s*[:=]/i;
const ADVANCED_TERMS = /\b(discriminant|polynomial|complex roots?|imaginary|quadratic formula|vieta|completing the square)\b/i;

export function reviewReply(i: ReviewInput): string[] {
  const issues: string[] = [];
  const { text } = i;
  if (DISCLAIMER.test(text)) issues.push("Remove any statement that you could not confirm the answer or that you are an AI. Standard facts are stated confidently.");
  const words = wordCount(text);
  const limit = i.level === "beginner" || i.level === "elementary" ? 330 : i.level === "advanced" ? 700 : 520;
  if (words > limit) issues.push(`Too long for this student (${words} words; keep it under about ${limit}). Teach only the next small step.`);
  if (i.firstLesson && (i.level === "beginner" || i.level === "elementary") && ADVANCED_TERMS.test(text.slice(0, 700))) issues.push("The opening uses technical terms (e.g. discriminant, polynomial, quadratic formula) before the basics. Start with the plain idea and an everyday example; introduce those terms later.");
  // A display-math block containing multiple lines is a common source of unexplained jumps:
  // students see several transformations at once, with no room for the reason between them.
  if (i.level === "beginner" || i.level === "elementary") {
    const compressedMath = /(\$\$|\\\[)[\s\S]*?(?:\\\\|\\begin\{(?:aligned|align|array)\})[\s\S]*?(\$\$|\\\])/m;
    if (compressedMath.test(text)) {
      issues.push("The maths is compressed into multiple transformation lines inside one display block. Rewrite it as ONE equation per display block, with a plain-language explanation between every equation. For factorisation by grouping, explain the division of each term in each group separately before showing the common bracket.");
    }
  }
  if (i.expectQuestion && !i.bankWillAsk) {
    const qs = text.split(/\n/).filter((l) => /\?\s*(?:\*\*|\*|_)?\s*$/.test(l.trim()) && !/^\s*[-*]?\s*\*?\*?(?:example|worked)/i.test(l)).length;
    if (qs > 1) issues.push("Ask exactly ONE question, as the last thing in the message.");
  }
  if (i.bankWillAsk && /\bwhat is the value of\b|\bdiscriminant D = b² − 4ac\?|your turn:/i.test(text)) issues.push("Do not write the practice question yourself; GeoNaija adds it below your message.");
  if (i.expectQuestion && REVEAL.test(text) && /\b(your turn|try (?:it|this)|exercise|practice|now you)\b/i.test(text)) issues.push("You solved the exercise in the same message that sets it. Exercises must be left for the student; use a different worked example.");
  for (const k of i.revealKeys) {
    // Only an explicit statement of the key counts ("the answer is 7", "correct option: B"); listing options is normal.
    const esc = k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (i.expectQuestion && new RegExp(`(?:answer|correct (?:option|choice))\\s*(?:is|:|=)\\s*\\(?(?:\\*\\*)?${esc}\\b`, "i").test(text)) { issues.push("You revealed the answer to the question you are asking. Remove it; the student must answer first."); break; }
  }
  return issues;
}

/** Last-resort cleanup if a regenerated reply still contains a banned disclaimer. */
export function stripDisclaimers(text: string): string {
  return text.split("\n").filter((l) => !DISCLAIMER.test(l)).join("\n").replace(/^⚠️.*$/gm, "").replace(/\n{3,}/g, "\n\n").trim();
}
