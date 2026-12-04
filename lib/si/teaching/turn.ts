import { gradeAnswer } from "./grade";
import type { Grade, LessonState, TurnKind } from "./types";

/**
 * What is the student doing this turn? A pure function of the message and the lesson state, so it is cheap, free of AI
 * cost, and testable. The tutor model is then told the result as a fact instead of being asked to guess.
 */
const CONFUSED = /\b(i (?:do ?n'?t|don't|dont|do not|still do ?n'?t|am not|'?m not) (?:understand|get|follow|see|know how)|(?:i'?m|i am|am) (?:confused|lost|stuck)|not clear|unclear|confus\w+|lost me|too (?:hard|difficult|fast|complicated)|(?:didn'?t|did not|can'?t|cannot|couldn'?t) (?:understand|get|follow)|how did you (?:get|do|arrive)|where did .+ come from|what do you mean|explain (?:that |it |this )?(?:again|more simply|better|differently)|(?:make it |say it )?simpler|i (?:don'?t|do not) (?:get|understand) (?:how|why|what|this|that|it))\b/i;
const GIVE_UP = /\b(i (?:give up|have no idea|don'?t know(?: the answer)?|do not know)|just (?:tell|show|give) me (?:the )?(?:answer|solution)|(?:show|tell|give|reveal) me the (?:answer|solution)|what(?:'| i)s the answer|reveal the answer|skip (?:this|it))\b/i;
const HINT = /^\s*(?:(?:can i|may i|could i)\s+(?:have|get)\s+)?(?:a |one )?(?:hint|clue|tip|help)\s*(?:please|pls)?[.!?]*\s*$|\b(?:give me|any|need) (?:a )?(?:hint|clue)\b/i;
const CONTINUE = /^\s*(?:ok(?:ay)?|yes|yeah|yep|sure|alright|next|continue|go on|go ahead|proceed|carry on|got it|i (?:get|understand|see) (?:it|now|that)|i understand|makes sense|understood|clear|nice|thanks?(?: you)?|thank you|more|and then\??|what(?:'| i)s next\??|ready)\s*[.!]*\s*$/i;
const TEACH_START = /\b(teach (?:me|us)|help me (?:to )?(?:understand|learn)|i (?:want|need|would like|'d like) to (?:learn|understand|study)|walk me through|lesson on|tutorial on|learn(?:ing)? about|explain\b.{0,80}\bto me|start (?:a )?(?:lesson|teaching))\b/i;

export interface TurnAnalysis { kind: TurnKind; grade?: Grade }

const looksLikeAnswerAttempt = (m: string) => m.trim().length <= 120 && !/\?\s*$/.test(m.trim());

export function analyzeTurn(message: string, lesson: LessonState | null | undefined): TurnAnalysis {
  const m = message.trim();
  const pending = lesson?.pending;

  if (TEACH_START.test(m) && !GIVE_UP.test(m)) {
    // "teach me …" while a question is open is a topic switch only if it is not the same topic restated
    return { kind: lesson ? "switch_topic" : "new_lesson" };
  }
  if (pending) {
    if (GIVE_UP.test(m)) return { kind: "give_up" };
    if (HINT.test(m)) return { kind: "hint" };
    if (CONFUSED.test(m)) return { kind: "confused" };
    if (looksLikeAnswerAttempt(m)) {
      const grade = gradeAnswer(pending, m);
      if (grade.verdict !== "ungradeable") return { kind: "answer", grade };
      // a short reply the grader could not parse: if the key is free-text, let the tutor judge it by meaning
      if (pending.kind === "text") return { kind: "answer", grade };
    }
    return { kind: "question" };
  }
  if (CONFUSED.test(m)) return { kind: "confused" };
  if (GIVE_UP.test(m) || HINT.test(m)) return { kind: "question" };
  if (CONTINUE.test(m)) return { kind: "continue" };
  return { kind: lesson ? "question" : "new_lesson" };
}

export { TEACH_START };
