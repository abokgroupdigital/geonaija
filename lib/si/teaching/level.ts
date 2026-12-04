import type { ExamBody, LevelId, LevelInfo, LevelSource } from "./types";

/**
 * Reads the learner's level from their own words. A stated level is always respected; otherwise the lesson starts accessibly
 * ("assumed") and adapts from how the student actually answers (see adaptLevel).
 */
const EXAM_BODY: [RegExp, ExamBody][] = [
  [/\b(jamb|utme|post-?utme)\b/i, "JAMB"],
  [/\b(waec|wassce)\b/i, "WAEC"],
  [/\b(neco|ssce)\b/i, "NECO"],
  [/\b(noun|national open university)\b/i, "NOUN"],
  [/\bnerdc\b/i, "NERDC"],
];
const COURSE_CODE = /\b([A-Z]{3})\s?-?(\d{3})\b/; // MTH102, GST 101 (case-sensitive on purpose: "the 102" is not a code)

const RULES: [LevelId, RegExp][] = [
  ["beginner", /\b(beginner|from scratch|from the (?:very )?(?:start|beginning)|basics?|i (?:know|understand) (?:nothing|nothing about)|know nothing|never (?:learnt|learned|studied)|new to|simple terms|simply|like i(?:'| a)m (?:5|five)|for dummies|totally lost|first time)\b/i],
  ["elementary", /\b(primary (?:school|[1-6])|basic [4-6]|jss ?[123]|junior secondary|junior school)\b/i],
  ["intermediate", /\b(sss ?[123]|ss ?[123]|senior secondary|secondary school|o-?level|high school)\b/i],
  ["advanced", /\b(advanced|complex (?:roots|numbers?|plane)|imaginary|rigorous(?:ly)?|prove|proof|derivation|a-?level|further math(?:ematics|s)?|undergraduate|postgraduate|msc|phd|vector calculus|eigen\w*|partial differential)\b/i],
];

export function detectExamBody(text: string): ExamBody | undefined {
  for (const [re, body] of EXAM_BODY) if (re.test(text)) return body;
  return undefined;
}

export function detectCourseCode(text: string): string | undefined {
  const m = COURSE_CODE.exec(text);
  if (!m) return undefined;
  // Only treat as a course code when it looks like a university course (3 letters + 3 digits) and is not an obvious word like "USD 100".
  if (["USD", "GBP", "EUR", "NGN", "COVID"].includes(m[1])) return undefined;
  return `${m[1]}${m[2]}`;
}

export function detectLevel(text: string, fallback?: { level: LevelId; source: LevelSource } | null): LevelInfo {
  const examBody = detectExamBody(text);
  const courseCode = detectCourseCode(text);
  const examish = /\b(exam(?:ination)?s?|past questions?|mock|prepare me|revision|revise)\b/i.test(text);
  // The more specific "who I am" statements win over the exam flag, which only says what I am doing.
  for (const [level, re] of RULES) if (re.test(text) && level !== "advanced") return { level, source: "stated", examBody, courseCode };
  if (RULES[3][1].test(text)) return { level: "advanced", source: "stated", examBody, courseCode };
  if (examBody || examish || courseCode) return { level: "exam", source: "stated", examBody, courseCode };
  if (fallback) return { level: fallback.level, source: fallback.source, examBody, courseCode };
  return { level: "beginner", source: "assumed", examBody, courseCode };
}

const ORDER: LevelId[] = ["beginner", "elementary", "intermediate", "advanced"];

/**
 * Adapts an ASSUMED or INFERRED level from performance: quick correct answers raise it, repeated mistakes lower it.
 * A level the student stated is never overridden.
 */
export function adaptLevel(level: LevelId, source: LevelSource, s: { correctInRow: number; wrongInRow: number }): { level: LevelId; changed: boolean } {
  if (source === "stated" || level === "exam") return { level, changed: false };
  const i = ORDER.indexOf(level);
  if (i < 0) return { level, changed: false };
  if (s.correctInRow >= 3 && i < ORDER.length - 1) return { level: ORDER[i + 1], changed: true };
  if (s.wrongInRow >= 3 && i > 0) return { level: ORDER[i - 1], changed: true };
  return { level, changed: false };
}

export const LEVEL_LABEL: Record<LevelId, string> = {
  beginner: "Beginner", elementary: "Elementary (JSS)", intermediate: "Intermediate (SSS)", advanced: "Advanced", exam: "Examination preparation",
};
