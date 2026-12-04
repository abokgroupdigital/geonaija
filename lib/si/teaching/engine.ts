import { adaptLevel, detectLevel } from "./level";
import { findQuadratic, renderQuadraticFacts, solveQuadratic } from "./math";
import { findBank, nextBankQuestion, type Bank } from "./practice";
import { buildTeachingSystem } from "./prompt";
import { parseHidden, renderQuestion, toPending, type HiddenBlock } from "./protocol";
import { detectSubject, extractTopic, getSubject } from "./subjects";
import { analyzeTurn } from "./turn";
import { parabolaDiagram, type DiagramBlock } from "./visuals";
import { newStats, type Grade, type LessonState, type LevelId, type PendingQuestion, type TurnKind } from "./types";

/** One graded answer, to be written to the learner's progress (signed-in students who have not switched tracking off). */
export interface LearningEvent { subject: string; topic: string; skill: string; correct: boolean }

export interface LearnerSummary {
  tracking: boolean;
  level?: LevelId;
  /** Mastery of the topic being taught, if the student has practised it before (filled in by planTurn once the topic is known). */
  thisTopic?: { mastery: number; attempts: number; correct: number; label: string; weakSkills: string[] };
  due: string[];
  /** Optional lookup supplied by the progress store: how this student did on a topic before. */
  topicView?: (subject: string, topic: string) => LearnerSummary["thisTopic"];
}

export interface PlanInput {
  message: string;
  lesson?: LessonState | null;
  learner?: LearnerSummary | null;
  /** True when a curriculum block (or the student's own document) was actually retrieved for this lesson. */
  syllabusChecked: boolean;
  baseSystem: string;
}

export interface TeachPlan {
  turn: TurnKind;
  grade?: Grade;
  /** Lesson state after this turn's grading, before the model's reply is applied. */
  state: LessonState;
  system: string;
  directive: string;
  toolFacts: string[];
  /** A verified question GeoNaija appends to the reply (the model does not write it). */
  bankQuestion?: PendingQuestion;
  events: LearningEvent[];
  maxTokens: number;
  limitationNote: string | null;
  bank: Bank | null;
  /** The student's own equation, if they gave one: used for the graph. */
  equation?: { a: number; b: number; c: number };
  done: boolean;
}

const keyText = (q: PendingQuestion) => (q.kind === "mcq" && q.options ? `${q.answer[0]}. ${q.options["ABCDEFGH".indexOf(q.answer[0])]}` : q.answer.join(" and "));
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const sameTopic = (a: string, b: string) => { const x = norm(a), y = norm(b); return x === y || x.includes(y) || y.includes(x); };

function freshState(message: string, prev: LessonState | null | undefined, learner: LearnerSummary | null | undefined): LessonState {
  const topic = extractTopic(message);
  const subject = detectSubject(`${topic} ${message}`);
  const lvl = detectLevel(message, learner?.level ? { level: learner.level, source: "profile" } : null);
  const bank = findBank(`${topic} ${message}`);
  return { v: 1, subject, topic, level: lvl.level, levelSource: lvl.source, examBody: lvl.examBody, courseCode: lvl.courseCode, stage: "teaching", stats: newStats(), bankIndex: bank ? bank.startIndex(lvl.level) : 0 };
}

const wordsFor = (level: LevelId) => (level === "beginner" || level === "elementary" ? 220 : level === "advanced" ? 520 : 380);

export function planTurn(input: PlanInput): TeachPlan {
  const { message, learner } = input;
  const analysis = analyzeTurn(message, input.lesson);
  let turn = analysis.kind;
  const events: LearningEvent[] = [];
  const toolFacts: string[] = [];

  // ---- which lesson are we in? ----
  let state: LessonState;
  const prev = input.lesson ?? null;
  if (turn === "new_lesson" || turn === "switch_topic") {
    const fresh = freshState(message, prev, learner);
    if (prev && turn === "switch_topic" && sameTopic(prev.topic, fresh.topic) && prev.subject === fresh.subject) { state = { ...prev, stage: "teaching", pending: undefined }; turn = "new_lesson"; }
    else { state = fresh; turn = "new_lesson"; }
  } else if (prev) {
    state = { ...prev, stats: { ...prev.stats, missed: { ...prev.stats.missed } } };
    const stated = detectLevel(message);
    if (stated.source === "stated" && stated.level !== state.level && /\b(?:for|at|in|level|i(?:'m| am))\b/i.test(message) && message.length < 160) { state.level = stated.level; state.levelSource = "stated"; }
  } else {
    // A teaching reply with no lesson on record (stateless client, or old conversation): start one from the message.
    state = freshState(message, null, learner); turn = turn === "continue" || turn === "question" ? "new_lesson" : turn;
  }
  const bank = findBank(`${state.topic} ${state.subject}`);
  const subj = getSubject(state.subject);

  // ---- exact facts for any equation the student gave ----
  let equation: TeachPlan["equation"];
  const q = findQuadratic(message);
  if (q) {
    const facts = solveQuadratic(q.a, q.b, q.c, q.variable);
    toolFacts.push(renderQuadraticFacts(facts, q.variable));
    equation = { a: q.a.num(), b: q.b.num(), c: q.c.num() };
  }

  // ---- apply grading / behaviour to the state ----
  const st = state.stats; const pend = state.pending;
  const record = (correct: boolean) => { if (pend) events.push({ subject: subj.record, topic: state.topic, skill: pend.skill, correct }); };
  let nextQ: { question: PendingQuestion; concept: string } | null = null;
  let done = false;
  const ask = (skillIndex: number, variant: number) => {
    if (!bank) return;
    if (skillIndex >= bank.skills.length) { done = true; state.stage = "summary"; return; }
    const r = nextBankQuestion(bank, skillIndex, variant, state.level);
    state.bankIndex = r.skillIndex; nextQ = { question: r.question, concept: r.concept };
  };

  if (turn === "answer" && pend && analysis.grade) {
    const g = analysis.grade; st.asked++;
    if (g.verdict === "correct") {
      st.correct++; st.correctInRow++; st.wrongInRow = 0; record(true);
      const adapted = adaptLevel(state.level, state.levelSource, st); if (adapted.changed) { state.level = adapted.level; state.levelSource = "inferred"; st.correctInRow = 0; }
      state.pending = undefined; ask(state.bankIndex + 1, st.asked);
    } else if (g.verdict === "wrong") {
      st.wrongInRow++; st.correctInRow = 0; st.missed[pend.skill] = (st.missed[pend.skill] ?? 0) + 1; record(false);
      const adapted = adaptLevel(state.level, state.levelSource, st); if (adapted.changed) { state.level = adapted.level; state.levelSource = "inferred"; st.wrongInRow = 0; }
      state.pending = undefined; ask(state.bankIndex, st.asked); // same skill, fresh numbers
    } else { /* text answer: the tutor judges it; its hidden verdict is applied in completeTurn */ }
  } else if (turn === "give_up" && pend) {
    st.asked++; st.wrongInRow++; st.correctInRow = 0; st.missed[pend.skill] = (st.missed[pend.skill] ?? 0) + 1; record(false);
    state.pending = undefined; ask(state.bankIndex, st.asked);
  } else if (turn === "confused") {
    st.confused++; st.correctInRow = 0;
    if (pend && bank) { state.pending = undefined; ask(state.bankIndex, st.asked + st.confused); }
    else if (!pend && bank && state.stage !== "summary") ask(state.bankIndex, st.asked + st.confused);
  } else if (turn === "continue" && !pend && bank) {
    ask(state.bankIndex, st.asked);
  } else if (turn === "new_lesson" && bank) {
    ask(state.bankIndex, 0);
  }
  const bankQuestion: PendingQuestion | undefined = (nextQ as { question: PendingQuestion } | null)?.question;
  const concept = (nextQ as { concept: string } | null)?.concept;

  // ---- limitation: never imply an official syllabus was checked ----
  const body = state.examBody ?? (state.courseCode ? `course ${state.courseCode}` : undefined);
  const limitation = body && !input.syllabusChecked
    ? `GeoNaija has not checked the official ${body === "NERDC" ? "NERDC" : body}${state.examBody && state.examBody !== "NOUN" ? " syllabus" : state.courseCode ? " course outline" : " syllabus"} for this lesson. It teaches the standard content of the topic; confirm the scope with your ${state.courseCode ? "course outline or lecturer" : "official syllabus"}.`
    : null;
  const limitationNote = limitation && (turn === "new_lesson") ? limitation : null;

  // ---- the instruction for this turn ----
  const lines: string[] = [];
  const level = state.level;
  const askLine = bankQuestion
    ? "Finish with one short lead-in sentence (for example \"Your turn.\"). GeoNaija will add the practice question and its options under your message, so do NOT write any question, options or answer yourself."
    : "Finish with exactly ONE question for the student (the last thing you write), then the hidden <lesson> line with its answer key.";
  const prior = learner?.tracking ? learner.topicView?.(subj.record, state.topic) : undefined;
  const progress = prior
    ? `Learner record (private; use it silently to pitch the lesson, never recite it): practised this topic before, mastery ${Math.round(prior.mastery * 100)}% over ${prior.attempts} questions (${prior.label})${prior.weakSkills.length ? `; often missed: ${prior.weakSkills.join(", ")}` : ""}. Start with a brief refresher of the weakest idea.`
    : "";

  switch (turn) {
    case "new_lesson":
      lines.push(`NEW LESSON: "${state.topic}" (${subj.label}).`,
        `Teach only the FIRST small step, not the whole topic: (1) what it is, in plain words, with one everyday Nigerian example; (2) the key form or formula once, with EVERY symbol explained${concept ? ` (focus: ${concept})` : ""}; (3) one short worked example with every step shown. Aim for about ${wordsFor(level)} words.`,
        askLine);
      if (progress) lines.push(progress);
      break;
    case "answer": {
      const g = analysis.grade!;
      if (g.verdict === "correct") {
        lines.push(`The student answered "${g.given}" to: "${pend!.prompt}". GeoNaija checked it: CORRECT.`,
          `In one or two sentences explain WHY it is correct (reinforce the reasoning, not just "well done").${st.correctInRow >= 2 ? " They are doing well, so raise the difficulty a little." : ""}`,
          done ? "The lesson's practice is complete: give a short summary of what they learned, say how they did, and suggest one next step. Ask no new question." : bankQuestion ? `Then teach the next small idea briefly${concept ? ` (${concept})` : ""} with one worked example, then ${askLine}` : `Then move to the next small idea and ${askLine}`);
      } else if (g.verdict === "wrong") {
        lines.push(`The student answered "${g.given}" to: "${pend!.prompt}". GeoNaija checked it: INCORRECT. The correct answer is ${keyText(pend!)}.`,
          g.diagnosis ? `Likely misconception: ${g.diagnosis}` : "Work out the likely misconception from their answer.",
          `Respond in this order: (1) say kindly it is not quite right and what they may have been thinking; (2) explain the misconception; (3) show the correct solution step by step with the same numbers, saying why each step is done; (4) then ${bankQuestion ? "give them another try at the SAME skill: " : ""}${askLine}`);
        if (st.wrongInRow >= 2) lines.push("They have now missed this skill more than once in a row. Go back to the prerequisite idea and explain it a DIFFERENT way before they try again.");
      } else {
        lines.push(`The student answered: "${g.given}" to the open question: "${pend!.prompt}". Reference answer (do not show it before grading): ${pend!.answer.join(" | ")}.`, "Judge their answer by meaning against the reference. Say what is right and what is missing, then continue. Add \"verdict\":\"correct\"|\"wrong\"|\"partial\" in the hidden <lesson> line.");
      }
      break;
    }
    case "confused":
      lines.push(`The student is confused: "${message.slice(0, 200)}" (times confused in this lesson: ${st.confused}).`,
        "Do NOT repeat your earlier explanation. (1) One warm sentence acknowledging it. (2) Explain the same idea in simpler words, in 2 or 3 smaller steps. (3) Use a DIFFERENT everyday example (money, a market stall, football, a bus). (4) If they asked how an answer was obtained, redo that calculation one line at a time and say why for each line. (5) Then check understanding with ONE tiny question.",
        st.confused >= 2 ? "They have been confused more than once: step back to the prerequisite idea they may be missing, and go slower." : "",
        pend && !bankQuestion ? "Keep the SAME open question in mind: it stays open." : askLine);
      break;
    case "give_up":
      lines.push(`The student gives up on: "${pend!.prompt}". The correct answer is ${keyText(pend!)}.`, `Reveal it kindly with no judgement, explain step by step how to get it, then ${bankQuestion ? "offer a similar one to try: " : ""}${askLine}`);
      break;
    case "hint":
      lines.push(`The student asks for a hint on: "${pend?.prompt}". Reference answer (NEVER state it): ${pend ? pend.answer.join(" | ") : ""}.`, "Give ONE helpful hint that points to the next step without revealing the answer, then stop and wait. Do not ask a new question; the open one still stands.");
      if (pend) pend.hintsGiven++;
      break;
    case "continue":
      lines.push("The student is ready to continue.", done ? "The practice for this lesson is complete: summarise what they learned and how they did, suggest one next step. Ask no new question." : bankQuestion ? `Teach the next small idea briefly${concept ? ` (${concept})` : ""} with one worked example, then ${askLine}` : `Teach the next small idea, then ${askLine}`);
      break;
    default: // question
      lines.push(`The student asks: "${message.slice(0, 300)}".`, `Answer it directly and at their level. ${pend ? `Then remind them in one short line that the earlier question ("${pend.prompt.slice(0, 120)}") is still open; do not repeat it in full and do not answer it.` : "Then offer the next step of the lesson in one line."}`);
  }
  if (analysis.kind === "answer" && analysis.grade?.verdict === "ungradeable") { /* handled above as text */ }
  if (toolFacts.length) lines.push("Exact values for the student's equation are in the context (QUADRATIC FACTS). Use them exactly.");

  const system = buildTeachingSystem(input.baseSystem, state, { limitation });
  const maxTokens = level === "advanced" || level === "exam" ? 1700 : done ? 1000 : 1200;
  return { turn, grade: analysis.grade, state, system, directive: lines.filter(Boolean).join("\n"), toolFacts, bankQuestion, events, maxTokens, limitationNote, bank, equation, done };
}

export interface CompletedTurn {
  answer: string;
  lesson: LessonState;
  choices?: string[];
  diagram?: DiagramBlock;
  events: LearningEvent[];
  hidden: HiddenBlock | null;
  pending?: PendingQuestion;
}

export function completeTurn(plan: TeachPlan, modelText: string): CompletedTurn {
  const { visible, hidden } = parseHidden(modelText);
  const state: LessonState = { ...plan.state, stats: { ...plan.state.stats, missed: { ...plan.state.stats.missed } } };
  const events = [...plan.events];
  let answer = visible;
  let pending = state.pending; // an open question survives hints and side questions

  if (plan.bankQuestion) {
    pending = plan.bankQuestion;
    answer = `${answer}\n\n${renderQuestion(pending)}`;
  } else if (hidden?.question && !plan.done && plan.turn !== "hint") {
    const p = toPending(hidden.question, visible);
    if (p) pending = p;
  }
  // The tutor judged a free-text answer itself.
  if (hidden?.verdict && plan.grade?.verdict === "ungradeable" && plan.state.pending === undefined && plan.turn === "answer") { /* pending was already consumed */ }
  if (hidden?.verdict && plan.turn === "answer" && plan.grade?.verdict === "ungradeable" && plan.state.pending) {
    const ok = hidden.verdict === "correct"; const st = state.stats; st.asked++;
    if (ok) { st.correct++; st.correctInRow++; st.wrongInRow = 0; } else { st.wrongInRow++; st.correctInRow = 0; st.missed[plan.state.pending.skill] = (st.missed[plan.state.pending.skill] ?? 0) + 1; }
    events.push({ subject: getSubject(state.subject).record, topic: state.topic, skill: plan.state.pending.skill, correct: ok });
    if (!hidden.question) pending = undefined;
  }

  state.pending = plan.done ? undefined : pending;
  state.stage = plan.done ? "summary" : state.pending ? "awaiting_answer" : "teaching";

  const diagramSrc = plan.equation ?? (hidden?.visual ? { a: hidden.visual.a, b: hidden.visual.b, c: hidden.visual.c } : null);
  const diagram = diagramSrc && state.subject === "mathematics" ? parabolaDiagram(diagramSrc.a, diagramSrc.b, diagramSrc.c) ?? undefined : undefined;
  const choices = state.pending?.kind === "mcq" && state.pending.options ? state.pending.options.map((o, i) => `${"ABCDEFGH"[i]}`) : undefined;
  return { answer, lesson: state, choices, diagram, events, hidden, pending: state.pending };
}

export { isTeachingText } from "./detect";
