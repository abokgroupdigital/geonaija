/**
 * Deterministic quality control of a tutor reply, run in code (no extra model call). It catches the failures that matter most
 * for learning: revealing the answer, asking several questions, ignoring the answer check, and boilerplate disclaimers.
 */
import { parseQuadratic, solveQuadratic } from "./quadratic";
import type { Intent } from "./intent";
import type { Reported } from "./lesson-state";
import type { PendingQuestion } from "./types";

export type IssueId = "reveals_answer" | "many_questions" | "no_question" | "contradicts_check" | "missing_state";
export interface Issue { id: IssueId; fix: string }

const DISCLAIMER_LINE = /(i (could not|couldn'?t|cannot|can'?t|am unable to|'m unable to) (independently )?(confirm|verify)|i (am|'m) not able to (independently )?(confirm|verify)|as an ai( language model)?\b|cannot be independently (confirmed|verified)|⚠️)/i;

/** Removes boilerplate "could not independently confirm" style lines from a teaching reply. */
export function stripDisclaimers(text: string): string {
  return text.split("\n").filter((l) => !DISCLAIMER_LINE.test(l)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

// Symbols sit OUTSIDE the \b group: a word boundary can never precede a checkmark, which would let "B ✓" slip through.
const REVEAL_WORDS = /\b(?:the (?:correct )?answer is|correct answer\s*[:\-]|answer\s*[:\-]\s*\S|solution\s*[:\-]\s*\S|(?:option\s*)?\(?[A-D]\)?\s+is (?:the )?(?:correct|right))|[✓✔✅]/i;

const questionLines = (text: string) => text.split("\n").map((l) => l.trim()).filter((l) => /\?\s*(\*\*|_)?\s*$/.test(l) && !/^[A-D][).]/.test(l));

export function reviewReply(i: { visible: string; found: boolean; reported: Reported | null; intent: Intent; check: { verdict: string } | null; pendingNow: PendingQuestion | null }): Issue[] {
  const issues: Issue[] = [];
  const { visible, reported, intent } = i;
  if (!i.found || !reported) issues.push({ id: "missing_state", fix: "Append the <lesson_state>…</lesson_state> block exactly as specified, after the visible text." });

  const p = reported?.pending ?? null;
  if (p) {
    // 1) The visible text must not give away the exercise it just asked.
    let leaked = REVEAL_WORDS.test(visible);
    const eq = parseQuadratic(p.prompt);
    const sol = eq ? solveQuadratic(eq) : null;
    if (sol && visible.includes(p.prompt.replace(/\s+/g, " ").trim()) === false) {
      const eqText = eq!.source.replace(/\s+/g, "");
      const squashed = visible.replace(/\s+/g, "").replace(/²/g, "^2");
      if (squashed.includes(eqText.replace(/\s+/g, "")) && sol.roots.every((r) => visible.replace(/\s+/g, "").includes(r.text.replace(/\s+/g, "")))) leaked = true;
    }
    if (leaked) issues.push({ id: "reveals_answer", fix: "Do NOT show the answer, the correct option, a checkmark, or any solution to the question you are asking. Remove it and only ask the question." });
    // 2) One question at a time.
    const qs = questionLines(visible.split("\n").slice(-8).join("\n"));
    if (qs.length >= 2) issues.push({ id: "many_questions", fix: "Ask exactly ONE question for the student, at the end, then stop." });
  } else if (!reported?.done && ["start", "switch", "continue", "confused"].includes(intent.kind) && visible.length > 40) {
    issues.push({ id: "no_question", fix: "End with exactly ONE question for the student (record it in the state block as pending)." });
  }

  // 3) The reply must agree with the code-computed check.
  if (intent.kind === "answer" && i.check && (i.check.verdict === "correct" || i.check.verdict === "incorrect")) {
    const head = visible.replace(/[*_#>]/g, "").trim().slice(0, 180);
    const says = /^(that'?s |you'?re |this is |yes\b|correct|right\b|exactly|well done|great|good (job|work)|perfect|spot on|nice)/i.test(head) && !/\b(not|n'?t)\b[^.!]{0,12}\b(right|correct)/i.test(head);
    const saysNo = /\b(not (quite |exactly )?(right|correct)|incorrect|wrong|not quite|almost|close,? but|unfortunately|mistake)\b/i.test(head);
    if (i.check.verdict === "correct" && saysNo) issues.push({ id: "contradicts_check", fix: "The student's answer is CORRECT (checked by code). Say so and explain why, instead of marking it wrong." });
    if (i.check.verdict === "incorrect" && says && !saysNo) issues.push({ id: "contradicts_check", fix: "The student's answer is INCORRECT (checked by code). Do not call it correct: name the misconception and explain the right reasoning." });
  }
  return issues;
}

export const retryInstruction = (issues: Issue[]) => `REVIEW OF YOUR DRAFT. Rewrite the complete reply (including the final <lesson_state> block) fixing these problems:\n- ${issues.map((x) => x.fix).join("\n- ")}`;
