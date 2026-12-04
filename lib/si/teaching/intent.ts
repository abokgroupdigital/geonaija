import type { IntentKind, Level, LessonState, Subject } from "./types";

export interface Intent {
  kind: IntentKind;
  subject: Subject | null;
  level: Level | null;
  /** Only set when the student SAID it (e.g. "I'm a beginner", "JSS2", "for JAMB"). */
  levelStated: boolean;
  topic: string;
  /** Exam body and/or course code the student named. Never treated as verified syllabus information. */
  exam: { body: string | null; course: string | null } | null;
}

const SUBJECT_WORDS: [Subject, RegExp][] = [
  ["physics", /\b(newton|force|velocity|acceleration|momentum|ohm|current|voltage|resistance|energy|motion|gravity|friction|pressure|wave|optics|lens|circuit|electric|magnet|thermodynamic|physics|kinematic|projectile)\w*/],
  ["chemistry", /\b(chemistry|chemical|atom|atomic|molecule|molar|mole\b|reaction|balanc\w+ (the )?(chemical )?equation|acid|base\b|alkali|periodic table|bonding|electrolysis|organic|titration|oxidation|reduction|ion\b|ionic|compound|element)\w*/],
  ["computer_science", /\b(python|javascript|java\b|html|css|sql|code|coding|program\w*|algorithm|loop|function|variable|array|database|debug\w*|compiler|software|computer science|data structure)\b/],
  ["english", /\b(grammar|tense|noun|verb|adjective|adverb|pronoun|essay|comprehension|punctuation|synonym|antonym|sentence|paragraph|letter writing|figure of speech|concord|english)\w*/],
  ["general", /\b(history|colonial|colonialism|independence|amalgamation|civil war|kingdom|empire|slave trade|citizenship)\b/],
  ["geography", /\b(geography|climate|rainfall|vegetation|relief|river|plateau|erosion|weathering|soil|map reading|population|latitude|longitude|rock|volcano|ocean|nigeria\w*|lagos|kano|abuja|state\b|resources)\b/],
  ["mathematics", /\b(math\w*|equation|quadratic|algebra\w*|fraction|geometry|trigonometr\w*|sine|cosine|calculus|derivative|integral|probability|statistic\w*|matrix|matrices|simultaneous|factori[sz]\w*|polynomial|theorem|indices|logarithm|surd|sequence|series|mth ?\d{3}|discriminant|roots?)\b/],
];

export function detectSubject(text: string): Subject | null {
  const t = text.toLowerCase();
  // Specific physics/chemistry/CS/English words beat the generic "equation": "Newton's second law" is physics even though it has a formula.
  for (const [s, re] of SUBJECT_WORDS) if (re.test(t)) return s;
  return null;
}

const EXAM_BODY = /\b(waec|neco|jamb|utme|ssce)\b/i;
const NOUN_BODY = /\bNOUN\b/; // case-sensitive on purpose: "noun" is also a grammar word
const COURSE_CODE = /\b([A-Za-z]{3})\s?(\d{3})\b/;
const NOT_COURSE = new Set(["jss", "sss", "ss", "abc", "faq", "pdf", "usd", "ngn"]);

export function detectExam(text: string): Intent["exam"] {
  const body = EXAM_BODY.exec(text)?.[1]?.toUpperCase() ?? (NOUN_BODY.test(text) ? "NOUN" : null);
  const c = COURSE_CODE.exec(text);
  const course = c && !NOT_COURSE.has(c[1].toLowerCase()) ? `${c[1].toUpperCase()}${c[2]}` : null;
  const wantsExam = /\b(exam(ination)?s?|past questions?|prepare me|tma|revision|test me)\b/i.test(text);
  return body || course || wantsExam ? { body, course } : null;
}

export function detectLevel(text: string): Level | null {
  const t = text.toLowerCase();
  if (/\b(waec|neco|jamb|utme|ssce)\b|\b(exam(ination)?s?|past questions?|prepare me for|tma)\b/.test(t) || NOUN_BODY.test(text)) return "exam";
  if (/\b(advanced|complex roots?|imaginary|rigorous|proof of|prove|vieta|undergraduate|university (?:student|level)|degree[- ]level)\b/.test(t)) return "advanced";
  if (/\b(beginner|from scratch|from the beginning|never (learned|learnt|studied|heard)|know nothing|no idea|new to|simple terms|like i'?m (5|five|a child))\b/.test(t)) return "beginner";
  if (/\b(jss ?[123]?|junior secondary|primary|basic (education|science|maths?|mathematics))\b/.test(t)) return "elementary";
  if (/\b(sss ?[123]?|ss ?[123]\b|senior secondary|secondary school|intermediate|high school)\b/.test(t)) return "intermediate";
  return null;
}

const CONFUSED = /\b(i (really )?(don'?t|do not|did ?n'?t|didn'?t) (understand|get|follow)|(do ?n'?t|not) (understand|getting it)|confus\w+|lost me|not clear|unclear|too (hard|difficult|fast|complicated)|explain (that|it|this) (again|differently|more simply|simpler)|(make it |say it )?(simpler|easier)|how did you get|where did (that|the \w+) come from|why did you|what do you mean|i'?m lost|i give up on understanding)\b/i;
const REVEAL = /\b((give|show|tell) me the (answer|solution)|what('?s| is) the (answer|solution)|i give up|reveal (the )?answer|just tell me)\b/i;
const START = /\b(teach me|tutor me|help me (understand|learn)|i want to learn|i('d| would) like to learn|lesson on|learn about|explain|what (is|are)|how (does|do)|why (does|do)|prepare me|study)\b/i;
const STRONG_START = /\b(teach me|tutor me|help me (understand|learn)|i want to learn|i('d| would) like to learn|lesson on|prepare me for)\b/i;
const CONTINUE = /^(ok(ay)?|yes|yeah|yep|continue|go on|next|proceed|sure|alright|got it|i (understand|get it)|move on|ready|let'?s go|go ahead)\W*$/i;

/** Pulls the subject matter out of "Now teach me Newton's second law of motion and prepare me for my exam". */
export function extractTopic(message: string): string {
  let t = message.replace(/\s+/g, " ").trim();
  t = t.replace(/^(now|ok(ay)?|please|can you|could you|i want you to|let'?s)\b[, ]*/i, "");
  const m = /\b(?:teach me|tutor me|help me (?:understand|learn)|i want to learn|i(?:'d| would) like to learn|lesson on|learn about|explain|prepare me for|what (?:is|are)|how (?:does|do)|why (?:does|do))\s+(.*)$/i.exec(t);
  t = (m ? m[1] : t);
  t = t.split(/\b(?:and (?:prepare|help|test|quiz|give)|so that|using|with the|for (?:my|the|jamb|waec|neco)|in detail|step by step)\b|[.?!;]/i)[0];
  t = t.replace(/^(about|on|the|me|how to)\s+/i, "").replace(/\s+/g, " ").trim();
  return t.slice(0, 80);
}

export function detectIntent(message: string, lesson: LessonState | null): Intent {
  const text = message.trim();
  const level = detectLevel(text);
  const subject = detectSubject(text);
  const base = { subject, level, levelStated: level !== null, exam: detectExam(text) };
  const mk = (kind: IntentKind, topic = ""): Intent => ({ kind, topic, ...base });

  if (lesson && CONFUSED.test(text)) return mk("confused");
  if (lesson?.pending && REVEAL.test(text)) return mk("reveal");
  if (STRONG_START.test(text) || (START.test(text) && !(lesson?.pending && text.length < 60))) {
    return mk(lesson ? "switch" : "start", extractTopic(text));
  }
  if (!lesson) return mk("start", extractTopic(text));
  if (lesson.pending && text.length <= 300) return mk("answer");
  if (CONTINUE.test(text)) return mk("continue");
  return mk("followup");
}
