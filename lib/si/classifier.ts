import type { Classification, AITask, AgentId } from "./types";
import { getActivity, type ActivityId } from "./activities";
import { hasConcreteProblem } from "./teaching/detect";

const has = (t: string, re: RegExp) => re.test(t);

/**
 * Deterministic task classifier. Cheap, testable, no model call.
 * Order matters: more specific intents are checked before general ones.
 */
export function classify(message: string, opts: { hasDocuments?: boolean; activity?: ActivityId; /** A lesson is in progress: short replies ("B", "I don't understand") belong to the tutor. */ lessonActive?: boolean } = {}): Classification {
  const t = message.toLowerCase();
  const reasons: string[] = [];
  const state: { task: AITask; agent: AgentId } = { task: "GENERAL_QA", agent: "knowledge" };

  const set = (tk: AITask, ag: AgentId, why: string) => {
    state.task = tk; state.agent = ag; reasons.push(why);
  };

  if (has(t, /\b(viva|defen[cs]e|examiner|mock (?:defen|viva)|practice (?:my )?presentation)\b/)) set("PRESENTATION", "coach", "viva / defence / presentation practice");
  else if (has(t, /\b(powerpoint|pptx|slides?|slide deck|presentation)\b/) && has(t, /\b(make|create|turn|generate|build|produce)\b/)) set("PRESENTATION", "project", "asks to produce slides");
  else if (has(t, /\b(final[- ]year project|assignment|lecturer|project (?:brief|requirements|instructions)|dissertation|seminar paper|proposal)\b/)) set("PROJECT_DESIGN", "project", "academic project work");
  else if (has(t, /\b(research gap|literature|systematic review|methodology|compare (?:these )?papers|citations?|journal)\b/)) set("RESEARCH", "research", "research / literature");
  else if (has(t, /\b(dataset|csv|spreadsheet|xlsx|correlation|regression|descriptive statistics|average of)\b/)) set("DATA_ANALYSIS", "stem", "data analysis");
  else if (has(t, /\b(itinerary|trip|vacation|holiday|tour|travel|hotel|budget of|flight|road trip)\b/) || has(t, /₦\s?\d/)) set("TRAVEL", "travel", "travel / trip planning");
  else if (has(t, /\b(exam|jamb|waec|neco|past questions?|mock exam|revision|study plan|timetable)\b/)) set("EXAM_PREPARATION", "tutor", "exam preparation");
  // A request to LEARN a topic is teaching even when it contains words like "equation" or "Newton" (these used to send
  // "Teach me quadratic equations" to the problem solver). A concrete problem with numbers still goes to the solver.
  else if (!has(t, /\b(nigeria|nigerian|state|governor|capital|geopolitical|lagos|kano|abuja)\b/) && !hasConcreteProblem(message) && has(t, /\b(teach (?:me|us)|help me (?:to )?(?:understand|learn)|i (?:want|need|would like) to (?:learn|understand)|walk me through|lesson on|tutorial on|learn(?:ing)? about|explain|what (?:is|are)|how (?:does|do)|why (?:does|do))\b/)) set("TUTORING", "tutor", "teaching request");
  else if (has(t, /(\d\s*[+\-*/^×÷]\s*\d)|\b(solve|calculate|compute|derive|integral|derivative|equation|formula|newton|voltage|current|torque|stoichiometr|molar|probability|matrix)\b/)) set("STEM_PROBLEM", "stem", "maths / science calculation");
  else if (has(t, /\b(teach me|explain|help me understand|what is|how does|why does|learn)\b/) && !has(t, /\b(nigeria|state|governor|capital|lagos|kano|abuja)\b/)) set("TUTORING", "tutor", "teaching request");
  else if (has(t, /\b(nigeria|nigerian|state|governor|capital|geopolitical|resources?|minerals?|population|lagos|kano|abuja|kaduna|rivers|oyo|enugu)\b/)) set("GEONAIJA_KNOWLEDGE", "knowledge", "Nigerian knowledge layer");

  if (opts.hasDocuments && state.task === "GENERAL_QA") set("DOCUMENT_ANALYSIS", "research", "user has uploaded documents");
  if (opts.hasDocuments && has(t, /\b(this (?:pdf|document|file|paper)|the (?:pdf|document|file|paper)|uploaded)\b/)) set("DOCUMENT_ANALYSIS", "research", "refers to an uploaded file");

  // Inside a lesson, a short reply is part of the lesson ("B", "7", "I don't understand"), whatever words it contains.
  if (opts.lessonActive && state.task !== "TUTORING" && state.task !== "EXAM_PREPARATION" && state.task !== "PRESENTATION") set("TUTORING", "tutor", "reply inside an active lesson");

  // A conversation belongs to one activity. If the message does not fit that activity's tasks (typically a short follow-up
  // such as "make day 2 cheaper"), the activity's own task and agent apply — so a Trip chat never drifts into another agent.
  if (opts.activity) {
    const act = getActivity(opts.activity);
    if (act.agent && act.defaultTask && !act.allowed.includes(state.task)) set(act.defaultTask, act.agent, `activity: ${act.label}`);
  }

  const { task, agent } = state;
  const complexSignals = t.length > 400 || has(t, /\b(prove|derive|compare|analy[sz]e|design|evaluate|critically|step[- ]by[- ]step)\b/);
  const complexity: Classification["complexity"] = complexSignals || ["RESEARCH", "PROJECT_DESIGN", "STEM_PROBLEM", "DATA_ANALYSIS"].includes(task) ? "complex" : "simple";

  const needsRetrieval = ["GEONAIJA_KNOWLEDGE", "DOCUMENT_ANALYSIS", "TRAVEL", "EXAM_PREPARATION", "TUTORING"].includes(task) || Boolean(opts.hasDocuments);
  const needsLiveData = task === "TRAVEL" && has(t, /\b(today|now|current|this (?:week|month)|open(?:ing)? hours|price|weather|flight)\b/);
  const needsDeterministicTools = task === "STEM_PROBLEM" || task === "DATA_ANALYSIS";
  // Cost control: verification only where a factual or numeric error is costly. Planning, outlining and coaching have no single
  // "correct" answer, so a verifier can only produce a meaningless warning there.
  const verify = complexity === "complex" && ["STEM_PROBLEM", "RESEARCH", "DATA_ANALYSIS"].includes(task);

  return { task, agent, complexity, needsRetrieval, needsLiveData, needsDeterministicTools, verify, reasons };
}
