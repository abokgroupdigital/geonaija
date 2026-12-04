import { checkRoots, extractNumbers, parseQuadratic, solveQuadratic, type AnswerVerdict } from "./quadratic";
import type { PendingQuestion } from "./types";

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9./-]+/g, " ").trim();
const letterOf = (s: string) => /^\s*\(?([A-Da-d])\b/.exec(s)?.[1]?.toUpperCase() ?? null;

/**
 * Judges the student's reply to the pending question WITHOUT asking a model, whenever that is possible
 * (multiple choice, a single number, the roots of a quadratic, exact text). Otherwise "unknown": the tutor judges,
 * and is given the expected answer privately.
 */
export function checkAnswer(pending: PendingQuestion, student: string): AnswerVerdict & { source: "roots" | "mcq" | "numeric" | "text" | "none" } {
  const none = { verdict: "unknown" as const, detail: "Not auto-checked: judge the reply against the expected answer yourself.", source: "none" as const };

  // 1) A "solve this quadratic" exercise is checked against exact roots computed by code, not against the model's own key.
  if (/\b(solve|find (the )?(roots?|solutions?|values? of)|roots?|zeros?)\b/i.test(pending.prompt)) {
    const eq = parseQuadratic(pending.prompt);
    const sol = eq ? solveQuadratic(eq) : null;
    if (sol) { const r = checkRoots(student, sol); if (r.verdict !== "unknown") return { ...r, source: "roots" }; }
  }

  if (pending.kind === "mcq") {
    const key = letterOf(pending.answer);
    const typed = /^\s*(?:option|choice|answer(?: is)?)?\s*[:\-]?\s*\(?([A-Da-d])\)?(?=$|[\s.,:;)!-])/.exec(student)?.[1]?.toUpperCase() ?? null;
    let given = typed;
    if (!given && pending.options?.length) {
      const hit = pending.options.findIndex((o) => norm(o.replace(/^\(?[A-Da-d][).:]\s*/, "")) === norm(student));
      if (hit >= 0) given = "ABCDEF"[hit];
    }
    if (key && given) return given === key ? { verdict: "correct", detail: `Option ${key} is correct.`, source: "mcq" } : { verdict: "incorrect", detail: `The student chose ${given}; the correct option is ${key}.`, source: "mcq" };
    return none;
  }

  if (pending.kind === "numeric") {
    const key = extractNumbers(pending.answer);
    const got = [...new Set(extractNumbers(student).map((n) => +n.toFixed(9)))];
    if (key.length === 1 && got.length === 1) return Math.abs(got[0] - key[0]) < 1e-6 ? { verdict: "correct", detail: `${key[0]} is correct.`, source: "numeric" } : { verdict: "incorrect", detail: `The student answered ${got[0]}; the expected answer is ${key[0]}.`, source: "numeric" };
    if (key.length > 1 && got.length === key.length) {
      const sk = [...key].sort((x, y) => x - y), sg = [...got].sort((x, y) => x - y);
      return sk.every((k, i) => Math.abs(k - sg[i]) < 1e-6) ? { verdict: "correct", detail: "All values match.", source: "numeric" } : { verdict: "incorrect", detail: `Expected ${sk.join(", ")}; the student answered ${sg.join(", ")}.`, source: "numeric" };
    }
    return none;
  }

  if (norm(student) === norm(pending.answer) && norm(student).length > 0) return { verdict: "correct", detail: "Matches the expected answer.", source: "text" };
  return none;
}
