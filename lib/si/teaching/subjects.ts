import type { SubjectId } from "./types";

/**
 * Subject registry. Adding a subject = adding one entry here (no other file changes): a matcher, a label and the teaching
 * approach the tutor must follow for it. Nothing in the engine switches on a subject name.
 */
export interface SubjectMode {
  id: SubjectId;
  label: string;
  match: RegExp;
  /** Words that name the subject outright. They outweigh generic words that several subjects share (e.g. "equation"). */
  strong: RegExp;
  /** How to teach it. Written as instructions to the tutor model. */
  approach: string;
  /** The school subject name used for curriculum look-ups and progress records. */
  record: string;
}

export const SUBJECTS: SubjectMode[] = [
  {
    id: "mathematics", label: "Mathematics", record: "Mathematics",
    strong: /\b(math(?:s|ematics)?|algebra|quadratic|calculus|trigonometry|geometry|logarithms?|mth\d{3})\b/i,
    match: /\b(math(?:s|ematics)?|algebra|quadratic|equations?|inequalit\w+|polynomials?|factori[sz]\w+|fractions?|indices|logarithms?|surds?|simultaneous|sequences?|series|trigonometry|sine|cosine|tangent|geometry|mensuration|calculus|differentiat\w+|integrat\w+|derivatives?|matrix|matrices|vectors?|probability|statistics|mean|median|mode|sets?|venn|mth\d{3}|gst1\d\d)\b/i,
    approach: `MATHEMATICS. Build the idea from something familiar before any symbols. Define every term in plain words the first time it appears. Show EVERY calculation step on its own line and say why each step is done; never skip an intermediate step; never jump to a formula without saying where it comes from and what every symbol stands for. Keep formulas, worked examples and exercises visibly separate (a worked example is solved for the student; an exercise is NOT solved). Check an answer by substituting it back. Offer a second method only when it genuinely helps understanding. Use LaTeX for all maths.`,
  },
  {
    id: "physics", label: "Physics", record: "Physics",
    strong: /\b(physics|newton\w*|velocity|momentum|acceleration|phy\d{3})\b/i,
    match: /\b(physics|newton\w*|force|motion|velocity|speed|acceleration|momentum|energy|work done|power|pressure|density|waves?|optics|lenses?|refraction|reflection|electricity|current|voltage|resistance|ohm\w*|circuits?|magnet\w*|gravity|friction|heat|thermal|radioactiv\w+|projectile|phy\d{3})\b/i,
    approach: `PHYSICS. Start with the physical idea and a real situation the student has seen (a bus braking, a kettle, a generator), then name the quantity. For every quantity give its symbol, its meaning and its SI unit. Present the formula, explain each symbol, then work an example with units carried through every line and a final check that the unit and size of the answer make sense. Use a diagram or graph when it removes confusion. Distinguish scalars from vectors where it matters.`,
  },
  {
    id: "chemistry", label: "Chemistry", record: "Chemistry",
    strong: /\b(chemistry|chemical|chemicals|molar|moles?|stoichiometr\w+|periodic table|chm\d{3})\b/i,
    match: /\b(chemistry|chemical|reactions?|balanc\w+ (?:the )?(?:chemical )?equations?|atoms?|molecules?|moles?|molar|stoichiometr\w+|acids?|bases?|salts?|ph\b|periodic table|electrolysis|oxidation|reduction|redox|bonding|ionic|covalent|organic|alkanes?|alkenes?|titration|chm\d{3})\b/i,
    approach: `CHEMISTRY. Explain the idea at particle level in plain words, then the symbols and formulae (say what each symbol and subscript means). When balancing an equation, count atoms of each element on both sides in a small table and adjust one coefficient at a time. For calculations, write the mole relationship first, then substitute with units. Describe a molecule or structure in words clearly enough that a diagram would not be required to follow it.`,
  },
  {
    id: "biology", label: "Biology", record: "Biology",
    strong: /\b(biology|photosynthesis|enzymes?|osmosis|genetics|bio\d{3})\b/i,
    match: /\b(biology|cells?|photosynthesis|respiration|enzymes?|osmosis|diffusion|genetics?|inheritance|dna|ecosystems?|reproduction|digestion|nutrition|classification|bio\d{3})\b/i,
    approach: `BIOLOGY. Explain the process in the order it happens, name each structure and say what it does, and link it to something observable (the body, a plant, farming, health). Introduce a technical term only after the plain description. Use a labelled table or flow of steps for processes. Check understanding by asking the student to predict what happens if one part changes.`,
  },
  {
    id: "geography", label: "Geography", record: "Geography",
    strong: /\b(geography|latitude|longitude|climate|rainfall|erosion|geo\d{3})\b/i,
    match: /\b(geography|map reading|maps?|latitude|longitude|climate|weather|rainfall|vegetation|relief|erosion|rivers?|drainage|population|settlement|urbani[sz]ation|migration|resources|agriculture|rocks?|weathering|plate|tectonic|contour|scale|geo\d{3})\b/i,
    approach: `GEOGRAPHY. Explain the process or pattern, then anchor it in real Nigerian examples (named states, rivers, relief, climate zones). Use GeoNaija's own state and resource records when a database block is supplied, and cite them in the text by state name. Use a map description, a table or a simple sketch description where location matters. Ask the student to apply the idea to a place they know.`,
  },
  {
    id: "computer_science", label: "Computer Science", record: "Computer Science",
    strong: /\b(computer science|programming|python|javascript|algorithms?|csc\d{3}|cos\d{3})\b/i,
    match: /\b(computer science|programming|coding|python|javascript|java\b|html|css|sql|algorithms?|variables?|loops?|functions?|arrays?|data structures?|binary|boolean|debug\w*|compile\w*|database|networking|csc\d{3}|cos\d{3}|ict)\b/i,
    approach: `COMPUTER SCIENCE. Explain the concept in everyday terms first, then show the smallest working example. When showing code, put it in a fenced code block and explain it line by line in plain language. Give the student a short exercise or a piece of buggy code to fix, and explain error messages and debugging steps rather than just the corrected code. Match the language and tools the student already uses.`,
  },
  {
    id: "english", label: "English Language", record: "English Language",
    strong: /\b(english|grammar|tenses?|comprehension|punctuation|eng\d{3})\b/i,
    match: /\b(english|grammar|tenses?|nouns?|verbs?|adjectives?|adverbs?|pronouns?|prepositions?|punctuation|comprehension|essay|letter writing|summary writing|vocabulary|concord|figures? of speech|lexis|oral english|eng\d{3})\b/i,
    approach: `ENGLISH LANGUAGE. Explain the rule with two or three short, clear examples, including a common Nigerian-English error and its correction. Show the wrong and right forms side by side. Give a short exercise; when the student answers, correct each mistake, say which rule it broke and why, and praise what was right. For writing, comment on one or two things at a time rather than rewriting everything.`,
  },
  {
    id: "general", label: "General", record: "General",
    strong: /(?!)/,
    match: /(?!)/,
    approach: `GENERAL SUBJECT. Explain the idea simply, give a concrete Nigerian example, state the key points, and check understanding with one short question before moving on.`,
  },
];

const BY_ID = new Map(SUBJECTS.map((s) => [s.id, s]));
export const getSubject = (id: SubjectId): SubjectMode => BY_ID.get(id)!;

/** The most specific matching subject: the one whose keywords appear most often. Ties go to registry order. */
export function detectSubject(text: string): SubjectId {
  let best: { id: SubjectId; n: number } | null = null;
  for (const s of SUBJECTS) {
    if (s.id === "general") continue;
    const n = (text.match(new RegExp(s.match.source, "gi")) ?? []).length + 3 * (text.match(new RegExp(s.strong.source, "gi")) ?? []).length;
    if (n > 0 && (!best || n > best.n)) best = { id: s.id, n };
  }
  return best?.id ?? "general";
}

/** Pulls "X" out of "teach me X", "explain X", "help me understand X" (falls back to the cleaned message). */
export function extractTopic(message: string): string {
  const t = message.replace(/\s+/g, " ").trim();
  const m = /(?:teach (?:me|us)|help me (?:to )?(?:understand|learn)|i (?:want|need|would like) to (?:learn|understand|know)|walk me through|explain(?: to me)?|lesson on|tutorial on|learn(?:ing)? about|what (?:is|are))\s+(?:about\s+)?(.+?)(?:[.?!]|\s+(?:using|with|and prepare|so that|because|then)\b|$)/i.exec(t);
  let topic = (m?.[1] ?? t).replace(/^(?:the|a|an)\s+/i, "").replace(/^(?:now|please)\s+/i, "").trim();
  // "MTH102 quadratic equations" → keep the words, drop the course code from the topic title
  topic = topic.replace(/\b[A-Z]{3}\s?\d{3}\b\s*/g, "").trim();
  topic = topic.replace(/[,;:]+$/, "").slice(0, 120);
  if (!topic) return "this topic";
  return topic.charAt(0).toUpperCase() + topic.slice(1);
}
