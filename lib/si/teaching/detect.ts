import { TEACH_START } from "./turn";

/** "Teach me …", "help me understand …", "explain … to me" and similar: a request to be taught rather than to be given a result. */
export const isTeachingText = (t: string) => TEACH_START.test(t) || /\b(?:explain|what (?:is|are)|how (?:does|do|is)|why (?:does|do|is)|understand)\b/i.test(t);

/** A concrete problem to solve ("solve 2x² + 5x − 3 = 0", "calculate 15% of 240") as opposed to a request to learn a topic. */
export const hasConcreteProblem = (t: string) =>
  /\b(?:solve|calculate|compute|evaluate|simplify|factori[sz]e|differentiate|integrate|find the (?:value|roots?|solutions?|area|volume|sum|product|derivative))\b/i.test(t) && /\d/.test(t)
  || /[a-z]\s*(?:\^|²)\s*2?\s*[+\-−]\s*\d|\d\s*[a-z]\s*(?:\^|²)|\d\s*[+\-−*/×÷^]\s*\d/i.test(t);

/**
 * Does this message start (or continue) an interactive LESSON, as opposed to wanting a straight answer? A lesson needs the
 * student to have asked to be taught: Learn/Exam mode, "teach me…", "explain…", "walk me through…", or a lesson already running.
 * A plain "What is inflation?" in Ask mode gets a clear, direct answer from the tutor instead of a quiz.
 */
export const wantsLesson = (message: string, activity: string | undefined, lessonActive: boolean) =>
  lessonActive || activity === "learn" || activity === "exam" || TEACH_START.test(message) || /\b(?:explain|lesson|tutorial|learn)\b/i.test(message);
