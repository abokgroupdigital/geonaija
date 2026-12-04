export interface PlanInput {
  course: string;
  examDate: Date;
  now?: Date;
  hoursPerWeek: number;
  topics: { name: string; mastery?: number }[];
  currentLevel?: string;
  targetGrade?: string;
}

export interface PlanPhase { name: string; start: string; end: string; focus: { topic: string; hours: number }[] }
export interface StudyPlan {
  course: string;
  daysLeft: number;
  totalHours: number;
  phases: PlanPhase[];
  mockExams: string[];
  notes: string[];
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * Deterministic study plan. Hours go to topics in proportion to how weak they are
 * (unknown mastery counts as 0.3), with the last ~25% of the time reserved for revision and mock exams.
 * It prepares a learner; it does not and cannot guarantee a grade.
 */
export function generateStudyPlan(p: PlanInput): StudyPlan {
  const now = p.now ?? new Date();
  if (!(p.hoursPerWeek > 0) || p.hoursPerWeek > 100) throw new Error("hoursPerWeek must be between 0 and 100");
  if (p.topics.length === 0) throw new Error("At least one topic is required");
  const daysLeft = Math.ceil((p.examDate.getTime() - now.getTime()) / 86_400_000);
  if (daysLeft < 1) throw new Error("The exam date must be in the future");

  const totalHours = round1((daysLeft / 7) * p.hoursPerWeek);
  const learnDays = Math.max(1, Math.floor(daysLeft * 0.75));
  const learnHours = round1(totalHours * 0.75);
  const weights = p.topics.map((t) => Math.max(0.1, 1 - (t.mastery ?? 0.3)));
  const sum = weights.reduce((a, b) => a + b, 0);
  const focus = p.topics.map((t, i) => ({ topic: t.name, hours: round1((weights[i] / sum) * learnHours) }));

  const phases: PlanPhase[] = [
    { name: "Learn & practise", start: iso(now), end: iso(addDays(now, learnDays - 1)), focus: [...focus].sort((a, b) => b.hours - a.hours) },
    { name: "Revision & mock exams", start: iso(addDays(now, learnDays)), end: iso(addDays(p.examDate, -1)), focus: focus.filter((f) => f.hours > 0).slice(0, 5).map((f) => ({ topic: f.topic, hours: round1((totalHours - learnHours) / Math.min(5, focus.length)) })) },
  ];
  if (daysLeft < 2) phases.pop();

  const mockCount = daysLeft >= 28 ? 3 : daysLeft >= 10 ? 2 : daysLeft >= 4 ? 1 : 0;
  const mockExams = Array.from({ length: mockCount }, (_, i) => iso(addDays(p.examDate, -Math.round(((mockCount - i) * Math.max(2, daysLeft * 0.25)) / mockCount) - 1)));

  const notes = ["Start with a short diagnostic quiz so the weak topics are measured, not guessed.", "Re-test every weak topic after studying it; the plan should be re-generated as your mastery scores change."];
  if (totalHours < 10) notes.push("Very little time is available — prioritise the highest-hour topics first.");
  return { course: p.course, daysLeft, totalHours, phases, mockExams, notes };
}
