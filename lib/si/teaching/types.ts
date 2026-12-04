/**
 * GeoNaija SI teaching engine: shared types.
 * Lesson state lives with the conversation (inside the assistant message's `blocks.lesson` JSON), so it needs no new table,
 * works for anonymous browsers too, and is deleted with the conversation. It is SERVER-ONLY: it holds answer keys,
 * and sanitizeBlocks() never copies it to the browser.
 */
export type LevelId = "beginner" | "elementary" | "intermediate" | "advanced" | "exam";
export type LevelSource = "stated" | "inferred" | "assumed" | "profile";
export type SubjectId = "mathematics" | "physics" | "chemistry" | "biology" | "geography" | "computer_science" | "english" | "general";
export type ExamBody = "WAEC" | "NECO" | "JAMB" | "NOUN" | "NERDC";

export interface LevelInfo { level: LevelId; source: LevelSource; examBody?: ExamBody; courseCode?: string }

export type QuestionKind = "mcq" | "numeric" | "text";

/** The question the student is currently expected to answer. `answer` is the key: never shown to the student before they reply. */
export interface PendingQuestion {
  kind: QuestionKind;
  prompt: string;
  /** mcq: option texts in display order (A, B, C, ...). */
  options?: string[];
  /** mcq: the letter ("B"). numeric: accepted values, e.g. ["3","-1/2"] (all must be given for a multi-root question). text: a reference answer. */
  answer: string[];
  /** The sub-skill being tested, e.g. "identify the coefficient b". Used for misconception tracking. */
  skill: string;
  /** mcq only: what choosing each wrong option usually means, indexed like `options` ("" for the correct one). Written by code for verified banks. */
  diagnoses?: string[];
  hintsGiven: number;
  /** True when the key was produced by GeoNaija's own code (verified), false when a model wrote it. */
  verified: boolean;
}

export interface LessonStats {
  asked: number;
  correct: number;
  wrongInRow: number;
  correctInRow: number;
  confused: number;
  /** skill → times missed in this lesson */
  missed: Record<string, number>;
}

export interface LessonState {
  v: 1;
  subject: SubjectId;
  topic: string;
  level: LevelId;
  levelSource: LevelSource;
  examBody?: ExamBody;
  courseCode?: string;
  stage: "teaching" | "awaiting_answer" | "summary";
  pending?: PendingQuestion;
  stats: LessonStats;
  /** Index of the next verified practice question to draw from a bank. */
  bankIndex: number;
}

export const newStats = (): LessonStats => ({ asked: 0, correct: 0, wrongInRow: 0, correctInRow: 0, confused: 0, missed: {} });

export type TurnKind =
  | "new_lesson"      // "Teach me X"
  | "answer"          // the student answered the pending question
  | "confused"        // "I don't understand"
  | "give_up"         // "I don't know" / "just tell me"
  | "hint"            // "give me a hint"
  | "continue"        // "ok", "next", "got it"
  | "switch_topic"    // a different topic mid-lesson
  | "question"        // a follow-up question or anything else
  ;

export interface Grade {
  verdict: "correct" | "wrong" | "ungradeable";
  given: string;
  /** The misconception implied by the chosen wrong option, when the bank knows it. */
  diagnosis?: string;
}
