import { parseFrac, Frac } from "./math";
import type { Grade, PendingQuestion } from "./types";

/**
 * Deterministic grading of a student's reply against the key. Multiple-choice and numeric answers are graded by code;
 * free-text answers are "ungradeable" here and the tutor is told the reference answer so it can judge meaning.
 */
const LETTERS = "ABCDEFGH";
const clean = (s: string) => s.toLowerCase().replace(/[−–—]/g, "-").replace(/\s+/g, " ").trim();

/** "b", "B.", "option b", "(c)", "2", "the second one", or the option text itself → option index, or null. */
const LEAD = /^(?:i (?:think|guess|believe|choose|pick|say|would say|'d say)|maybe|probably|my answer is|the answer is|answer is|answer|it(?:'s| is)|is it|going with|i'll go with|i will go with)\s+(?:that\s+)?(?:it(?:'s| is)\s+)?/;
export function parseChoice(reply: string, options: string[]): number | null {
  let r = clean(reply).replace(/[.!)(,:]+$/g, "").replace(/^[("']+/g, "");
  for (let i = 0; i < 3 && LEAD.test(r); i++) r = r.replace(LEAD, "");
  let m = /^(?:option|answer|choice|it(?:'| i)s|i (?:choose|pick|think (?:it(?:'| i)s)?|say)|my answer is|is it|going with)?\s*\(?([a-h])\)?(?:\s+is (?:correct|right))?$/.exec(r);
  if (m) { const i = LETTERS.indexOf(m[1].toUpperCase()); if (i >= 0 && i < options.length) return i; }
  m = /^(?:option|answer|number|no\.?)?\s*([1-8])$/.exec(r);
  if (m && Number(m[1]) <= options.length && !options.some((o) => clean(o) === m![1])) return Number(m[1]) - 1;
  // the option text itself (exact, ignoring case/space); numbers must match exactly, never as a substring
  const exact = options.findIndex((o) => clean(o) === r || clean(o) === r.replace(/^(?:it(?:'| i)s|answer is|my answer is|i think)\s+/, ""));
  if (exact >= 0) return exact;
  const letterWithText = /^\(?([a-h])[).:]\s*(.+)$/.exec(r);
  if (letterWithText) { const i = LETTERS.indexOf(letterWithText[1].toUpperCase()); if (i >= 0 && i < options.length) return i; }
  return null;
}

/** Every number in a reply ("x = 3 or x = -1/2", "2 and 3", "−5") as exact fractions. */
export function extractNumbers(reply: string): Frac[] {
  const t = clean(reply).replace(/x\s*=/g, " ").replace(/(\d),(\d{3})\b/g, "$1$2");
  const found = t.match(/-?\s?\d+(?:\.\d+)?(?:\s?\/\s?\d+(?:\.\d+)?)?/g) ?? [];
  return found.map((f) => parseFrac(f.replace(/\s/g, ""))).filter((f): f is Frac => f != null);
}

export function gradeAnswer(q: PendingQuestion, reply: string): Grade {
  const given = reply.trim().slice(0, 200);
  if (q.kind === "mcq" && q.options) {
    const i = parseChoice(reply, q.options);
    if (i == null) return { verdict: "ungradeable", given };
    const correct = LETTERS[i] === q.answer[0];
    return { verdict: correct ? "correct" : "wrong", given: `${LETTERS[i]}. ${q.options[i]}`, diagnosis: correct ? undefined : q.diagnoses?.[i] || undefined };
  }
  if (q.kind === "numeric") {
    const keys = q.answer.map((a) => parseFrac(a)).filter((a): a is Frac => a != null);
    const got = extractNumbers(reply);
    if (keys.length === 0 || got.length === 0) return { verdict: "ungradeable", given };
    const uniq = (xs: Frac[]) => xs.filter((x, i) => xs.findIndex((y) => y.eq(x)) === i);
    const gotU = uniq(got), keyU = uniq(keys);
    // The student must give every root and nothing else (a repeated root counts once).
    const correct = gotU.length === keyU.length && keyU.every((k) => gotU.some((g) => g.eq(k)));
    const partial = !correct && keyU.some((k) => gotU.some((g) => g.eq(k)));
    return { verdict: correct ? "correct" : "wrong", given, diagnosis: partial ? "Partly right: at least one value matches, but the set of answers is not complete or has an extra wrong value." : undefined };
  }
  return { verdict: "ungradeable", given };
}
