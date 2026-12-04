export interface MasteryState { mastery: number; attempts: number; correct: number; streak: number }
export const EMPTY_MASTERY: MasteryState = { mastery: 0, attempts: 0, correct: 0, streak: 0 };

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

/** Exponential moving average toward the latest score; first attempts move faster. */
export function updateMastery(prev: MasteryState, outcome: { correct: number; total: number }, now = new Date()) {
  if (outcome.total <= 0 || outcome.correct < 0 || outcome.correct > outcome.total) throw new Error("Invalid quiz outcome");
  const score = outcome.correct / outcome.total;
  const alpha = prev.attempts === 0 ? 0.6 : prev.attempts < 3 ? 0.4 : 0.3;
  const mastery = clamp01(prev.mastery + alpha * (score - prev.mastery));
  const streak = score >= 0.7 ? prev.streak + 1 : 0;
  const days = mastery < 0.5 ? 1 : mastery < 0.7 ? 3 : mastery < 0.85 ? 7 : 14;
  return {
    mastery,
    attempts: prev.attempts + outcome.total,
    correct: prev.correct + outcome.correct,
    streak,
    lastPracticedAt: now,
    nextReviewAt: new Date(now.getTime() + days * 86_400_000),
    level: mastery >= 0.85 ? "MASTERED" : mastery >= 0.6 ? "PROFICIENT" : mastery >= 0.35 ? "DEVELOPING" : "WEAK",
  } as const;
}

export const masteryLevel = (m: number) => (m >= 0.85 ? "MASTERED" : m >= 0.6 ? "PROFICIENT" : m >= 0.35 ? "DEVELOPING" : "WEAK") as "MASTERED" | "PROFICIENT" | "DEVELOPING" | "WEAK";

export function weakestTopics<T extends { topic: string; mastery: number }>(records: T[], n = 3): T[] {
  return [...records].sort((a, b) => a.mastery - b.mastery).slice(0, n);
}

export interface QuizQuestion { id: string; topic: string; answer: number }
export function evaluateQuiz(questions: QuizQuestion[], answers: Record<string, number>) {
  const perTopic = new Map<string, { correct: number; total: number }>();
  let correct = 0;
  for (const q of questions) {
    const t = perTopic.get(q.topic) ?? { correct: 0, total: 0 };
    t.total++;
    if (answers[q.id] === q.answer) { t.correct++; correct++; }
    perTopic.set(q.topic, t);
  }
  return { correct, total: questions.length, percent: questions.length ? Math.round((correct / questions.length) * 100) : 0, perTopic: [...perTopic].map(([topic, v]) => ({ topic, ...v })) };
}
