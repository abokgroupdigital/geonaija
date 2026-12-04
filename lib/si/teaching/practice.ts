import { F, Frac, findQuadratic, solveQuadratic, standardForm, type QuadraticFacts } from "./math";
import type { LevelId, PendingQuestion } from "./types";

/**
 * Verified practice banks. For topics we can compute exactly, the question, the options AND the answer key are produced
 * by code, so a student is never marked wrong against a bad key and a lesson never needs a second AI call to check one.
 * Other topics fall back to model-written questions (marked verified:false). Add a bank = add one entry to BANKS.
 */
export interface BankSkill { skill: string; concept: string; make(variant: number, level: LevelId): PendingQuestion }
export interface Bank { id: string; topic: RegExp; skills: BankSkill[]; startIndex(level: LevelId): number }

const LETTERS = "ABCDEFGH";
const EQS: [number, number, number][] = [[3, 7, 4], [2, -5, -3], [1, -5, 6], [1, 2, -8], [4, -4, 1], [2, 3, -2], [5, 0, -20], [1, -6, 5], [3, -2, -1], [1, 4, 3]];
const eq = (v: number) => EQS[v % EQS.length];
const show = (a: number, b: number, c: number) => standardForm(F(a), F(b), F(c));

/** Puts the correct option at a position that changes with the variant, so "always B" never works. */
function mcq(prompt: string, correct: string, wrong: { text: string; why: string }[], skill: string, variant: number): PendingQuestion {
  const opts = [{ text: correct, why: "" }, ...wrong.filter((w, i, arr) => w.text !== correct && arr.findIndex((x) => x.text === w.text) === i)].slice(0, 4);
  const pos = (variant * 2 + 1) % opts.length; // 1,3,1,3 … deterministic
  const ordered = [...opts.slice(1)]; ordered.splice(pos, 0, opts[0]);
  return { kind: "mcq", prompt, options: ordered.map((o) => o.text), answer: [LETTERS[pos]], skill, diagnoses: ordered.map((o) => o.why), hintsGiven: 0, verified: true };
}

const coefName = { a: "the coefficient of x² (the number multiplying x²)", b: "the coefficient of x (the number multiplying the plain x)", c: "the constant term (the number with no x)" } as const;

function identify(which: "a" | "b" | "c"): BankSkill["make"] {
  return (variant) => {
    const [a, b, c] = eq(variant); const val = { a, b, c }[which];
    const others = (["a", "b", "c"] as const).filter((k) => k !== which);
    const wrong = [
      ...others.map((k) => ({ text: String({ a, b, c }[k]), why: `That is ${k}, ${coefName[k]}. ${which} is ${coefName[which]}.` })),
      { text: String(-val), why: `Sign slip: the sign belongs to the number. In ${show(a, b, c)} the ${which}-term is ${val < 0 ? "negative" : "positive"}, so ${which} = ${val}.` },
    ].filter((w) => w.text !== String(val));
    return mcq(`In ${show(a, b, c)}, what is the value of ${which}?`, String(val), wrong, `identify the coefficient ${which}`, variant);
  };
}

function disc(variant: number): PendingQuestion {
  const [a, b, c] = eq(variant + 2); const D = b * b - 4 * a * c;
  return mcq(`For ${show(a, b, c)}, what is the discriminant D = b² − 4ac?`, String(D),
    [{ text: String(b * b), why: "You stopped at b². The discriminant also subtracts 4ac." },
     { text: String(b * b + 4 * a * c), why: "Check the sign of 4ac: you must SUBTRACT 4ac, and a negative c makes −4ac positive." },
     { text: String(b - 4 * a * c), why: "b must be squared first: use b², not b." }],
    "calculate the discriminant", variant);
}

function nature(variant: number): PendingQuestion {
  const [a, b, c] = eq(variant + 5); const D = b * b - 4 * a * c;
  const correct = D > 0 ? "Two different real roots" : D === 0 ? "One repeated real root" : "No real roots";
  const text = (x: string) => ({ text: x, why: `Not this: here D = ${D}. D > 0 gives two real roots, D = 0 gives one repeated root, D < 0 gives no real roots.` });
  return mcq(`For ${show(a, b, c)}, D = ${D}. What does that tell you about the roots?`, correct, ["Two different real roots", "One repeated real root", "No real roots"].filter((x) => x !== correct).map(text), "interpret the discriminant", variant);
}

const SOLVE_SETS: [number, number, number][] = [[1, -5, 6], [1, 2, -8], [2, -5, -3], [1, -6, 5], [3, -2, -1], [1, 4, 3]];
function solve(variant: number): PendingQuestion {
  const [a, b, c] = SOLVE_SETS[variant % SOLVE_SETS.length]; const f = solveQuadratic(F(a), F(b), F(c));
  return { kind: "numeric", prompt: `Solve ${show(a, b, c)} for x. Give both roots (for example: 2 and 3).`, answer: f.roots.map(String), skill: "solve using the quadratic formula", hintsGiven: 0, verified: true };
}

function substitute(variant: number): PendingQuestion {
  const [a, b, c] = eq(variant + 1); const f = solveQuadratic(F(a), F(b), F(c));
  const isRoot = variant % 2 === 0; const r = f.roots[0] ?? F(1);
  const x = isRoot ? r : r.add(F(1));
  const val = F(a).mul(x).mul(x).add(F(b).mul(x)).add(F(c));
  const ok = val.isZero();
  return mcq(`Is x = ${x} a root of ${show(a, b, c)}?`, ok ? "Yes, it is a root" : "No, it is not a root",
    [{ text: ok ? "No, it is not a root" : "Yes, it is a root", why: `Substitute x = ${x}: the left side becomes ${val}. A root makes the left side exactly 0; here it is ${ok ? "0, so it IS a root" : `${val}, so it is NOT a root`}.` }], "check a root by substitution", variant);
}

/** [a, b, c, re, im] with re = −b/2a and im = √(4ac − b²)/2a written as a fraction. Each row is checked in the tests. */
const COMPLEX_SETS: [number, number, number, Frac, Frac][] = [
  [1, 2, 5, F(-1), F(2)], [1, -4, 13, F(2), F(3)], [1, 0, 4, F(0), F(2)], [2, 2, 5, F(-1, 2), F(3, 2)],
];
const pairText = (re: Frac, im: Frac) => {
  const i = im.eq(F(1)) ? "i" : `${im}i`;
  return re.isZero() ? `${i} and -${i}` : `${re} + ${i} and ${re} - ${i}`;
};
function complexRoots(variant: number): PendingQuestion {
  const [a, b, c, re, im] = COMPLEX_SETS[variant % COMPLEX_SETS.length];
  const root4 = F(Math.round(Math.sqrt(4 * a * c - b * b)));
  return mcq(`Solve ${show(a, b, c)} over the complex numbers. Which pair of roots is correct?`, pairText(re, im),
    [{ text: pairText(re.neg().isZero() ? re : re.neg(), im), why: "The real part is −b/2a: check its sign. It is the same for both roots; only the imaginary part changes sign." },
     { text: "No roots exist", why: "Roots always exist over the complex numbers. D < 0 only means they are not real." },
     { text: pairText(re, root4), why: "The imaginary part is √(−D) divided by 2a, not √(−D) on its own: remember to divide by 2a." }],
    "find complex roots", variant);
}

export const BANKS: Bank[] = [
  {
    id: "quadratic", topic: /\bquadratic|ax\s*\^?2|second[- ]degree\b/i,
    skills: [
      { skill: "identify the coefficient b", concept: "reading a, b and c from ax² + bx + c = 0", make: identify("b") },
      { skill: "identify the coefficient c", concept: "the constant term c (and signs)", make: identify("c") },
      { skill: "identify the coefficient a", concept: "the leading coefficient a", make: identify("a") },
      { skill: "calculate the discriminant", concept: "the discriminant D = b² − 4ac and how to calculate it step by step", make: disc },
      { skill: "interpret the discriminant", concept: "what D tells you: two, one or no real roots", make: nature },
      { skill: "solve using the quadratic formula", concept: "the quadratic formula x = (−b ± √D) / 2a, with a worked example", make: solve },
      { skill: "check a root by substitution", concept: "checking an answer by substituting it back", make: substitute },
      { skill: "find complex roots", concept: "complex roots when D < 0 (√−1 = i)", make: complexRoots },
    ],
    startIndex: (level) => (level === "advanced" ? 3 : level === "intermediate" ? 3 : level === "exam" ? 3 : 0),
  },
];

export function findBank(topicText: string): Bank | null {
  return BANKS.find((b) => b.topic.test(topicText)) ?? null;
}

/** The question for the student's current position. A wrong answer repeats the SAME skill with a fresh variant. */
export function nextBankQuestion(bank: Bank, skillIndex: number, variant: number, level: LevelId): { question: PendingQuestion; skillIndex: number; concept: string } {
  const i = Math.min(Math.max(skillIndex, 0), bank.skills.length - 1);
  const s = bank.skills[i];
  return { question: s.make(variant, level), skillIndex: i, concept: s.concept };
}

export const isBankDone = (bank: Bank, skillIndex: number) => skillIndex >= bank.skills.length;

export type { QuadraticFacts };
export { Frac, findQuadratic };
