import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "@/lib/si/classifier";
import { AIRouter } from "@/lib/si/router";
import { Orchestrator, type OrchestratorResult, type UsageRecord } from "@/lib/si/orchestrator";
import type { AIModelConfig, AIProvider, ContextItem } from "@/lib/si/types";
import { sanitizeBlocks, safeSvg } from "@/lib/si/blocks";
import { adaptLevel, detectCourseCode, detectExamBody, detectLevel } from "@/lib/si/teaching/level";
import { detectSubject, extractTopic, getSubject, SUBJECTS } from "@/lib/si/teaching/subjects";
import { F, findQuadratic, parseFrac, solveQuadratic, standardForm } from "@/lib/si/teaching/math";
import { BANKS, nextBankQuestion } from "@/lib/si/teaching/practice";
import { extractNumbers, gradeAnswer, parseChoice } from "@/lib/si/teaching/grade";
import { analyzeTurn } from "@/lib/si/teaching/turn";
import { parseHidden, renderQuestion, toPending } from "@/lib/si/teaching/protocol";
import { reviewReply, stripDisclaimers } from "@/lib/si/teaching/quality";
import { MATHEMATICS_EXPLANATION_PROTOCOL } from "@/lib/si/teaching/prompt";
import { parabolaDiagram } from "@/lib/si/teaching/visuals";
import { parseLessonState } from "@/lib/si/teaching/state";
import { newStats, type LessonState } from "@/lib/si/teaching/types";
import type { LearningEvent } from "@/lib/si/teaching/engine";

const M = (slot: 1 | 2 | 3): AIModelConfig => ({ slot, provider: "openai", name: `m${slot}` });

// ───────────────────────── levels, subjects, topics ─────────────────────────
test("level: stated levels are respected; nothing stated starts accessibly (assumed)", () => {
  assert.deepEqual([detectLevel("Teach me quadratic equations").level, detectLevel("Teach me quadratic equations").source], ["beginner", "assumed"]);
  assert.equal(detectLevel("I'm in JSS2, teach me fractions").level, "elementary");
  assert.equal(detectLevel("I am in SS2 and need help with indices").level, "intermediate");
  assert.equal(detectLevel("Explain quadratic equations using the discriminant and complex roots").level, "advanced");
  assert.equal(detectLevel("Explain it from scratch, I know nothing").level, "beginner");
  assert.equal(detectLevel("JAMB past questions on algebra").level, "exam");
  assert.equal(detectLevel("Teach me MTH102 quadratic equations and prepare me for my examination.").level, "exam");
  assert.equal(detectLevel("teach me", { level: "intermediate", source: "profile" }).level, "intermediate", "a saved level is used when nothing is stated");
  assert.equal(detectLevel("beginner please", { level: "advanced", source: "profile" }).level, "beginner", "what they say now beats what was saved");
});
test("level: exam bodies and course codes; currency codes are not courses", () => {
  assert.equal(detectExamBody("Prepare me for WAEC"), "WAEC"); assert.equal(detectExamBody("UTME 2027"), "JAMB"); assert.equal(detectExamBody("NOUN exams"), "NOUN"); assert.equal(detectExamBody("hello"), undefined);
  assert.equal(detectCourseCode("MTH102 quadratic"), "MTH102"); assert.equal(detectCourseCode("GST 101 revision"), "GST101"); assert.equal(detectCourseCode("I paid USD 100"), undefined);
});
test("level adapts from performance, but a stated level is never overridden", () => {
  assert.deepEqual(adaptLevel("beginner", "assumed", { correctInRow: 3, wrongInRow: 0 }), { level: "elementary", changed: true });
  assert.deepEqual(adaptLevel("intermediate", "inferred", { correctInRow: 0, wrongInRow: 3 }), { level: "elementary", changed: true });
  assert.equal(adaptLevel("beginner", "stated", { correctInRow: 9, wrongInRow: 0 }).changed, false);
  assert.equal(adaptLevel("exam", "assumed", { correctInRow: 9, wrongInRow: 0 }).changed, false);
});
test("subjects: each of the six required subjects is detected and has its own teaching approach; adding a subject needs only a registry entry", () => {
  assert.equal(detectSubject("Teach me quadratic equations"), "mathematics");
  assert.equal(detectSubject("Newton's second law of motion"), "physics");
  assert.equal(detectSubject("Balance this chemical equation"), "chemistry");
  assert.equal(detectSubject("How does erosion shape river valleys in Nigeria"), "geography");
  assert.equal(detectSubject("Explain loops in Python"), "computer_science");
  assert.equal(detectSubject("Explain the present perfect tense"), "english");
  assert.equal(detectSubject("Tell me something interesting"), "general");
  const approaches = new Set(SUBJECTS.map((s) => s.approach));
  assert.equal(approaches.size, SUBJECTS.length, "no two subjects share a generic approach");
  assert.match(getSubject("physics").approach, /SI unit/); assert.match(getSubject("chemistry").approach, /balanc/i); assert.match(getSubject("computer_science").approach, /line by line/); assert.match(getSubject("english").approach, /exercise/i); assert.match(getSubject("geography").approach, /Nigerian/);
});
test("topic extraction", () => {
  assert.equal(extractTopic("Teach me quadratic equations."), "Quadratic equations");
  assert.equal(extractTopic("Now teach me Newton's second law of motion"), "Newton's second law of motion");
  assert.equal(extractTopic("Teach me MTH102 quadratic equations and prepare me for my examination."), "Quadratic equations");
  assert.equal(extractTopic("Explain quadratic equations using the discriminant and complex roots."), "Quadratic equations");
});

// ───────────────────────── exact maths ─────────────────────────
test("maths: equations are found inside sentences and solved exactly", () => {
  const q = findQuadratic("Solve 2x² + 5x - 3 = 0 and explain")!;
  const f = solveQuadratic(q.a, q.b, q.c);
  assert.deepEqual([String(q.a), String(q.b), String(q.c), String(f.D)], ["2", "5", "-3", "49"]);
  assert.deepEqual(f.roots.map(String), ["-3", "1/2"]);
  assert.ok(f.substitution.every((s) => s.endsWith(": 0")), "both roots verified by exact substitution");
  assert.equal(f.discriminantWorking, "5² − 4(2)(-3) = 25 + 24 = 49");
  const sets: [string, string[]][] = [["x² - 5x + 6 = 0", ["2", "3"]], ["x^2 = 4x - 3", ["1", "3"]], ["6x² − x − 1 = 0", ["-1/3", "1/2"]], ["0.5x² - 2 = 0", ["-2", "2"]], ["x² + 4x + 4 = 0", ["-2"]]];
  for (const [t, roots] of sets) { const e = findQuadratic(t)!; assert.deepEqual(solveQuadratic(e.a, e.b, e.c).roots.map(String), roots, t); }
  const irr = findQuadratic("2x² - 3x - 1 = 0")!; assert.deepEqual(solveQuadratic(irr.a, irr.b, irr.c).exact, ["(3+√17)/4", "(3-√17)/4"]);
  const cx = findQuadratic("x² + 2x + 5 = 0")!; const cf = solveQuadratic(cx.a, cx.b, cx.c); assert.equal(cf.kind, "complex"); assert.deepEqual(cf.exact, ["-1 + 2i", "-1 - 2i"]);
  assert.equal(findQuadratic("Teach me quadratic equations."), null); assert.equal(findQuadratic("x^3 + x = 0"), null); assert.equal(findQuadratic("What is 2 + 2 = 4"), null);
  assert.equal(standardForm(F(1), F(0), F(-9)), "x² - 9 = 0"); assert.equal(parseFrac("-1/2")!.toString(), "-1/2"); assert.equal(parseFrac("abc"), null);
});
test("maths: an exhaustive randomised check that every root really solves its equation", () => {
  let n = 0;
  for (let a = -6; a <= 6; a++) for (let b = -9; b <= 9; b++) for (let c = -9; c <= 9; c += 2) {
    if (a === 0) continue;
    const f = solveQuadratic(F(a), F(b), F(c));
    for (const r of f.roots) { assert.ok(F(a).mul(r).mul(r).add(F(b).mul(r)).add(F(c)).isZero(), `${a},${b},${c}`); n++; }
    const D = b * b - 4 * a * c; assert.equal(f.kind, D > 0 ? "two-real" : D === 0 ? "repeated" : "complex");
  }
  assert.ok(n > 300, `only ${n} roots checked`);
});

// ───────────────────────── verified practice bank ─────────────────────────
test("bank: every question's key is correct by independent calculation, options are unique, and the key position varies", () => {
  const bank = BANKS[0]; const letters = new Set<string>();
  for (let sk = 0; sk < bank.skills.length; sk++) for (let v = 0; v < 12; v++) {
    const { question: q } = nextBankQuestion(bank, sk, v, "beginner");
    assert.equal(q.verified, true);
    if (q.kind === "mcq") {
      assert.equal(new Set(q.options).size, q.options!.length, `${q.prompt} has duplicate options`);
      const key = q.options!["ABCDEFGH".indexOf(q.answer[0])]; assert.ok(key !== undefined);
      assert.equal(q.diagnoses![["ABCDEFGH".indexOf(q.answer[0])] as unknown as number], "", "no diagnosis on the right answer");
      assert.ok(q.diagnoses!.every((d, i) => i === "ABCDEFGH".indexOf(q.answer[0]) || d.length > 10), "every wrong option explains the misconception");
      letters.add(q.answer[0]);
      const eq = findQuadratic(q.prompt);
      if (eq && /what is the value of ([abc])/.test(q.prompt)) { const w = /value of ([abc])\?/.exec(q.prompt)![1] as "a" | "b" | "c"; assert.equal(key, String(eq[w])); }
      if (eq && /discriminant D = b² − 4ac\?/.test(q.prompt)) assert.equal(key, String(solveQuadratic(eq.a, eq.b, eq.c).D));
    } else {
      const eq = findQuadratic(q.prompt)!; assert.deepEqual(q.answer, solveQuadratic(eq.a, eq.b, eq.c).roots.map(String));
    }
  }
  assert.ok(letters.size >= 2, "the right answer is not always the same letter");
  // substitution and complex questions: re-derive independently
  for (let v = 0; v < 8; v++) {
    const q = nextBankQuestion(bank, 6, v, "beginner").question; const eq = findQuadratic(q.prompt)!; const x = parseFrac(/x = ([-\d/]+) a root/.exec(q.prompt)![1])!;
    const isRoot = eq.a.mul(x).mul(x).add(eq.b.mul(x)).add(eq.c).isZero(); assert.equal(q.options![["ABCDEFGH".indexOf(q.answer[0])] as unknown as number], isRoot ? "Yes, it is a root" : "No, it is not a root");
    const c = nextBankQuestion(bank, 7, v, "advanced").question; const ce = findQuadratic(c.prompt)!; const sf = solveQuadratic(ce.a, ce.b, ce.c);
    const ck = c.options![["ABCDEFGH".indexOf(c.answer[0])] as unknown as number]; assert.equal(sf.kind, "complex"); for (const part of ck.split(" and ")) assert.ok(sf.exact.some((e) => e.replace(/\s/g, "") === part.replace(/\s/g, "")), `${ck} vs ${sf.exact}`);
  }
});

// ───────────────────────── grading & turn analysis ─────────────────────────
test("grading: letters, numbers, option text and natural phrasing; sign slips are diagnosed", () => {
  const q = nextBankQuestion(BANKS[0], 0, 0, "beginner").question; // b in 3x²+7x+4 → options 3,7,4,-7 key B
  for (const ok of ["B", "b.", "option b", "(B)", "7", "It's 7", "I think it is 7", "my answer is b"]) assert.equal(gradeAnswer(q, ok).verdict, "correct", ok);
  assert.equal(gradeAnswer(q, "A").verdict, "wrong"); assert.match(gradeAnswer(q, "A").diagnosis!, /That is a/);
  assert.match(gradeAnswer(q, "D").diagnosis!, /Sign slip/); assert.equal(gradeAnswer(q, "the sky is blue").verdict, "ungradeable");
  const s = nextBankQuestion(BANKS[0], 5, 0, "beginner").question; // roots 2 and 3
  for (const ok of ["2 and 3", "x = 3 or x = 2", "2, 3", "3 2"]) assert.equal(gradeAnswer(s, ok).verdict, "correct", ok);
  assert.equal(gradeAnswer(s, "3").verdict, "wrong"); assert.match(gradeAnswer(s, "3").diagnosis!, /Partly right/); assert.equal(gradeAnswer(s, "x = -2 and x = 3").verdict, "wrong");
  assert.deepEqual(extractNumbers("x=-1/2 or x = 3").map(String), ["-1/2", "3"]); assert.equal(parseChoice("c", ["a", "b"]), null);
});
test("turns: confusion, give-up, hints, answers, topic switches", () => {
  const q = nextBankQuestion(BANKS[0], 0, 0, "beginner").question;
  const lesson: LessonState = { v: 1, subject: "mathematics", topic: "Quadratic equations", level: "beginner", levelSource: "assumed", stage: "awaiting_answer", pending: q, stats: newStats(), bankIndex: 0 };
  assert.equal(analyzeTurn("Teach me quadratic equations.", null).kind, "new_lesson");
  assert.equal(analyzeTurn("I don't understand how you got that answer.", lesson).kind, "confused");
  assert.equal(analyzeTurn("I don't understand how you got that answer.", null).kind, "confused");
  assert.equal(analyzeTurn("just tell me the answer", lesson).kind, "give_up"); assert.equal(analyzeTurn("hint please", lesson).kind, "hint");
  assert.equal(analyzeTurn("B", lesson).kind, "answer"); assert.equal(analyzeTurn("Now teach me Newton's second law of motion", lesson).kind, "switch_topic");
  assert.equal(analyzeTurn("why do we square b?", lesson).kind, "question");
  assert.equal(analyzeTurn("ok", { ...lesson, pending: undefined }).kind, "continue");
});

// ───────────────────────── protocol, quality, safety ─────────────────────────
test("protocol: the hidden answer key is stripped (even when cut off) and malformed blocks are ignored", () => {
  const raw = `Force is a push or pull.\n\nWhich is a unit of force?\nA. Joule  B. Newton  C. Watt\n<lesson>{"question":{"kind":"mcq","options":["Joule","Newton","Watt"],"answer":["B"],"skill":"units of force"}}</lesson>`;
  const { visible, hidden } = parseHidden(raw);
  assert.doesNotMatch(visible, /lesson|answer/i); assert.equal(hidden!.question!.answer.toString(), "B");
  const p = toPending(hidden!.question!, visible)!; assert.equal(p.answer[0], "B"); assert.equal(p.verified, false);
  assert.equal(toPending({ kind: "mcq", options: ["x", "y"], answer: "Newton", skill: "s" }, "")!, null, "an answer that matches no option is unusable, so nothing is graded against it");
  assert.equal(parseHidden("hi <lesson>{not json}</lesson>").hidden, null); assert.equal(parseHidden("hi <lesson>{\"question\":{\"ki").visible, "hi");
  const q = nextBankQuestion(BANKS[0], 0, 0, "beginner").question; assert.doesNotMatch(renderQuestion(q), /KEY|correct/i); assert.match(renderQuestion(q), /\*\*B\.\*\* 7/);
});
test("quality: disclaimers, jargon-first openings, length, giving away answers and double questions are caught", () => {
  const base = { level: "beginner" as const, turn: "new_lesson" as const, firstLesson: true, expectQuestion: true, bankWillAsk: false, revealKeys: [] as string[] };
  assert.equal(reviewReply({ ...base, text: "A quadratic equation is an equation where x is squared, like $x^2=4$. What is x²?" }).length, 0);
  assert.ok(reviewReply({ ...base, text: "I could not independently confirm this answer. Hello." }).some((i) => /could not confirm/.test(i)));
  assert.ok(reviewReply({ ...base, text: "The discriminant of a polynomial determines the quadratic formula roots." }).some((i) => /technical terms/.test(i)));
  assert.ok(reviewReply({ ...base, text: "word ".repeat(400) }).some((i) => /Too long/.test(i)));
  assert.ok(reviewReply({ ...base, text: "What is a?\nWhat is b?\nWhat is c?" }).some((i) => /exactly ONE question/.test(i)));
  assert.ok(reviewReply({ ...base, revealKeys: ["7"], text: "Which is b? The answer is 7" }).some((i) => /revealed the answer/.test(i)));
  assert.ok(reviewReply({ ...base, bankWillAsk: true, text: "Your turn: what is the value of b?" }).some((i) => /Do not write the practice question/.test(i)));
  assert.equal(reviewReply({ ...base, level: "advanced", firstLesson: true, text: "The discriminant D = b² − 4ac decides the nature of the roots." }).length, 0, "advanced students may meet the terms immediately");
  assert.doesNotMatch(stripDisclaimers("⚠️ I could not independently confirm this answer.\n\nReal content."), /confirm/);
});
test("diagram: parabola drawn from numbers is safe, labelled, and refuses bad input; the safe-SVG gate rejects script", () => {
  const d = parabolaDiagram(2, 5, -3)!; assert.match(d.alt, /vertex/); assert.match(d.alt, /x = -3 and x = 0.5/); assert.ok(safeSvg(d.svg));
  assert.match(parabolaDiagram(1, 2, 5)!.alt, /does not cross the x-axis/); assert.equal(parabolaDiagram(0, 1, 1), null); assert.equal(parabolaDiagram(1, NaN, 1), null);
  for (const bad of ['<svg><script>alert(1)</script></svg>', '<svg onload="x()"></svg>', '<svg><a href="javascript:x"></a></svg>', '<svg><image href="https://x/y.png"/></svg>', "<div></div>", 5]) assert.equal(safeSvg(bad as unknown), null);
});
test("state: stored lesson JSON is validated; sanitizeBlocks never exposes the lesson or answer key to the browser", () => {
  const q = nextBankQuestion(BANKS[0], 0, 0, "beginner").question;
  const lesson: LessonState = { v: 1, subject: "mathematics", topic: "Quadratic equations", level: "beginner", levelSource: "assumed", stage: "awaiting_answer", pending: q, stats: newStats(), bankIndex: 0 };
  assert.deepEqual(parseLessonState(JSON.parse(JSON.stringify(lesson)))!.pending!.answer, ["B"]);
  assert.equal(parseLessonState({ v: 2 }), null); assert.equal(parseLessonState({ ...lesson, level: "genius" }), null); assert.equal(parseLessonState(null), null);
  const pub = sanitizeBlocks({ lesson, task: "TUTORING", choices: ["A", "B", "<b>"], lessonInfo: { topic: "Quadratic equations", subject: "mathematics", level: "beginner", answered: 0, correct: 0, awaitingAnswer: true }, diagram: { alt: "x", svg: "<svg><script/></svg>" } })!;
  assert.equal((pub as Record<string, unknown>).lesson, undefined); assert.deepEqual(pub.choices, ["A", "B"]); assert.equal(pub.diagram, undefined);
  assert.doesNotMatch(JSON.stringify(pub), /"answer"|diagnoses|"pending"/);
});

// ───────────────────────── routing (the root cause) ─────────────────────────
test("routing: 'Teach me …' reaches the tutor even when it mentions equations or Newton; concrete problems still reach the solver", () => {
  for (const m of ["Teach me quadratic equations.", "Explain quadratic equations using the discriminant and complex roots.", "Teach me MTH102 quadratic equations and prepare me for my examination.", "Now teach me Newton's second law of motion"]) {
    const c = classify(m); assert.equal(c.agent, "tutor", m); assert.equal(c.verify, false, `${m} must not run the verifier that produced the 'could not confirm' banner`);
  }
  assert.equal(classify("Solve 2x² + 5x - 3 = 0").agent, "stem"); assert.equal(classify("calculate 15% of 240").agent, "stem");
  assert.equal(classify("What is the capital of Kogi State?").agent, "knowledge"); assert.equal(classify("Explain Nigeria's oil and gas resources").agent, "knowledge");
  assert.equal(classify("B", { lessonActive: true }).agent, "tutor"); assert.equal(classify("7", { lessonActive: true, activity: "ask" }).agent, "tutor");
});

// ───────────────────────── full lesson simulations (acceptance tests 1-6) ─────────────────────────
interface Call { system: string; prompt: string }
function lab(modelReply: (c: Call, n: number) => string, retrieveItems: ContextItem[] = []) {
  const calls: Call[] = []; const events: LearningEvent[] = []; const logs: UsageRecord[] = [];
  const provider = (id: AIModelConfig["provider"]): AIProvider => ({ id, async generate(_m, req) { const c = { system: req.system ?? "", prompt: req.prompt }; calls.push(c); return { text: modelReply(c, calls.length), inputTokens: 1, outputTokens: 1 }; } });
  const router = new AIRouter({ models: [M(1), M(2), M(3)], getProvider: provider });
  const o = new Orchestrator({ router, retrieve: async () => retrieveItems, log: async (r) => void logs.push(r), learner: { load: async () => ({ tracking: true, due: [] }), record: async (_u, e) => void events.push(...e) } });
  let lesson: LessonState | null = null; const history: { role: "user" | "assistant"; content: string }[] = [];
  const say = async (message: string): Promise<OrchestratorResult> => {
    const r = await o.handle({ message, userId: "u1", activity: "learn", history, lesson });
    lesson = (r.blocks.lesson as LessonState | undefined) ?? lesson; history.push({ role: "user", content: message }, { role: "assistant", content: r.answer });
    return r;
  };
  return { say, calls, events, logs, get lesson() { return lesson; } };
}
const PLAIN = (c: Call) => (c.prompt.includes("CORRECT") ? "That is right because b is the number multiplying the plain x. Next idea: the discriminant. Your turn." : "A quadratic equation is an equation where the unknown is squared, like $x^2 = 9$. Written in general form it is $ax^2+bx+c=0$, where $a$, $b$ and $c$ are just numbers. Example: in $3x^2+7x+4=0$, $a=3$, $b=7$, $c=4$. Your turn.");

test("TEST 1: 'Teach me quadratic equations.' → tutor, simple intro, ONE verified question, waits for the student", async () => {
  const l = lab(PLAIN); const r = await l.say("Teach me quadratic equations.");
  assert.equal(r.classification.agent, "tutor"); assert.equal(r.status, "OK"); assert.equal(l.calls.length, 1, "no verifier call, no extra generation");
  assert.match(l.calls[0].system, /MATHEMATICS/); assert.match(l.calls[0].system, /Beginner[\s\S]*assumed/); assert.match(l.calls[0].system, /do not interrogate/i);
  assert.match(l.calls[0].prompt, /NEW LESSON: "Quadratic equations"/); assert.match(l.calls[0].prompt, /do NOT write any question/);
  assert.doesNotMatch(r.answer, /could not independently confirm|⚠️/); assert.doesNotMatch(r.answer, /discriminant/i, "no jargon before the basics");
  assert.equal((r.answer.match(/\*\*Your turn:\*\*/g) ?? []).length, 1, "exactly one question");
  assert.match(r.answer, /what is the value of b\?/); assert.match(r.answer, /\*\*A\.\*\* 3/);
  assert.equal(l.lesson!.stage, "awaiting_answer"); assert.deepEqual(r.blocks.choices, ["A", "B", "C", "D"]); assert.equal(r.blocks.notes, undefined, "no blanket 'unverified' banner on ordinary teaching");
  assert.equal(l.lesson!.pending!.answer[0], "B"); assert.equal(l.events.length, 0, "nothing is graded before the student answers");
});

test("TEST 1b/3: a correct answer is confirmed and the lesson moves on; a WRONG answer is diagnosed, explained, and the student gets another try", async () => {
  const l = lab(PLAIN); await l.say("Teach me quadratic equations.");
  const ok = await l.say("B");
  assert.match(l.calls[1].prompt, /GeoNaija checked it: CORRECT/); assert.match(l.calls[1].prompt, /explain WHY it is correct/);
  assert.equal(l.lesson!.stats.correct, 1); assert.equal(l.lesson!.bankIndex, 1, "advanced to the next skill"); assert.match(ok.answer, /value of c\?/);
  assert.deepEqual(l.events, [{ subject: "Mathematics", topic: "Quadratic equations", skill: "identify the coefficient b", correct: true }]);
  const bad = await l.say("A"); // c-question (key B=4?) answer A is wrong
  assert.match(l.calls[2].prompt, /INCORRECT/); assert.match(l.calls[2].prompt, /The correct answer is /); assert.match(l.calls[2].prompt, /Likely misconception: That is a/); assert.match(l.calls[2].prompt, /step by step with the same numbers/);
  assert.equal(l.lesson!.stats.wrongInRow, 1); assert.equal(l.lesson!.bankIndex, 1, "same skill again with new numbers"); assert.match(bad.answer, /value of c\?/);
  assert.equal(l.events[1].correct, false); assert.equal(l.events[1].skill, "identify the coefficient c");
});

test("TEST 1c: the student is never told the key before answering; a hint does not reveal it either", async () => {
  const l = lab(PLAIN); const first = await l.say("Teach me quadratic equations.");
  const key = l.lesson!.pending!.options![0 + "ABCDEFGH".indexOf(l.lesson!.pending!.answer[0])];
  assert.doesNotMatch(l.calls[0].prompt, new RegExp(`Reference answer`), "the key is not even sent to the model when GeoNaija writes the question");
  await l.say("give me a hint");
  assert.match(l.calls[1].prompt, /ONE helpful hint/); assert.match(l.calls[1].prompt, /NEVER state it/); assert.equal(l.lesson!.pending!.hintsGiven, 1); assert.equal(l.lesson!.stage, "awaiting_answer", "the question stays open");
  assert.equal(key, "7");
  assert.doesNotMatch(JSON.stringify(sanitizeBlocks(first.blocks)), /"answer"|diagnoses|"pending"|"lesson"/);
});

test("TEST 2: 'I don't understand how you got that answer.' → simpler, different example, smaller steps, check again; never the same explanation", async () => {
  const l = lab(PLAIN); await l.say("Teach me quadratic equations."); const before = l.lesson!.pending!.prompt;
  const r = await l.say("I don't understand how you got that answer.");
  assert.match(l.calls[1].prompt, /Do NOT repeat your earlier explanation/); assert.match(l.calls[1].prompt, /DIFFERENT everyday example/); assert.match(l.calls[1].prompt, /one line at a time/); assert.match(l.calls[1].prompt, /ONE tiny question/);
  assert.equal(l.lesson!.stats.confused, 1); assert.notEqual(l.lesson!.pending!.prompt, before, "a fresh question with new numbers"); assert.equal(l.lesson!.bankIndex, 0, "same skill, not advanced");
  assert.equal(l.events.length, 0, "confusion is not a wrong answer");
  await l.say("I still don't get it");
  assert.match(l.calls[2].prompt, /confused more than once[\s\S]*prerequisite/); assert.equal(l.lesson!.stats.confused, 2); assert.match(r.answer, /Your turn/);
});

test("TEST 3b: repeated mistakes → the tutor is told to rebuild the prerequisite and the level eases; quick success raises it", async () => {
  const l = lab(PLAIN); await l.say("Teach me quadratic equations.");
  for (let i = 0; i < 2; i++) { const p = l.lesson!.pending!; const wrong = "ABCD"["ABCD".indexOf(p.answer[0]) === 0 ? 1 : 0]; await l.say(wrong); }
  assert.match(l.calls[2].prompt, /missed this skill more than once[\s\S]*DIFFERENT way/); assert.equal(l.lesson!.stats.wrongInRow, 2);
  const l2 = lab(PLAIN); await l2.say("Teach me quadratic equations.");
  for (let i = 0; i < 3; i++) { const p = l2.lesson!.pending!; await l2.say(p.answer[0]); }
  assert.equal(l2.lesson!.level, "elementary", "three right in a row raised an ASSUMED level"); assert.equal(l2.lesson!.levelSource, "inferred");
});

test("TEST 4: advanced request → advanced level respected from the start (discriminant stage), accurate maths in context", async () => {
  const l = lab(PLAIN); const r = await l.say("Explain quadratic equations using the discriminant and complex roots.");
  assert.equal(r.classification.agent, "tutor"); assert.match(l.calls[0].system, /Advanced \/ university level/); assert.match(l.calls[0].system, /stated/); assert.equal(l.lesson!.bankIndex, 3, "starts at the discriminant, not at 'what is b'");
  assert.match(r.answer, /discriminant D = b² − 4ac\?/); assert.doesNotMatch(l.calls[0].system, /Assume NO prior knowledge/);
  const l3 = lab(PLAIN); await l3.say("Teach me quadratic equations. Use this one: x² + 2x + 5 = 0");
  assert.match(l3.calls[0].prompt, /QUADRATIC FACTS/); assert.match(l3.calls[0].prompt, /no real roots: two complex conjugate roots/); assert.match(l3.calls[0].prompt, /-1 \+ 2i ; x = -1 - 2i/);
});

test("TEST 5: NOUN MTH102 exam prep → course scope not claimed as verified; ask for the outline; becomes verified only when material was actually retrieved", async () => {
  const l = lab(PLAIN); const r = await l.say("Teach me MTH102 quadratic equations and prepare me for my examination.");
  assert.match(l.calls[0].system, /Examination preparation/); assert.match(l.calls[0].system, /SYLLABUS LIMITATION: GeoNaija has not checked/); assert.match(l.calls[0].system, /Never say a lesson follows an official syllabus/);
  assert.match(String(r.blocks.notes), /has not checked the official course MTH102 course outline|has not checked the official/); assert.equal(l.lesson!.courseCode, "MTH102"); assert.equal(l.lesson!.level, "exam");
  const curriculum: ContextItem = { kind: "GEONAIJA_DATABASE", label: "Mathematics · SS2 · Term FIRST Week 3: Quadratic equations", text: "Solution of quadratic equations. (Source: NERDC Scheme of Work, 2025)" };
  const l2 = lab(PLAIN, [curriculum]); const r2 = await l2.say("Teach me JAMB quadratic equations and prepare me for the exam.");
  assert.doesNotMatch(l2.calls[0].system, /SYLLABUS LIMITATION/); assert.equal(r2.blocks.notes?.some((n) => /has not checked/.test(n)) ?? false, false);
});

test("TEST 6: 'Now teach me Newton's second law' mid-lesson → physics mode, fresh lesson, old question dropped; free-form questions use the model-written key", async () => {
  const phys = (c: Call) => c.system.includes("PHYSICS") ? `Force makes things speed up. Newton's second law: $F = ma$, where F is force in newtons (N), m is mass in kilograms (kg) and a is acceleration in m/s². Example: 2 kg accelerating at 3 m/s² needs $F = 2\\times3 = 6$ N.\n\nWhich quantity is measured in kilograms?\nA. Force  B. Mass  C. Acceleration\n<lesson>{"question":{"kind":"mcq","options":["Force","Mass","Acceleration"],"answer":["B"],"skill":"identify mass"}}</lesson>` : PLAIN(c);
  const l = lab(phys); await l.say("Teach me quadratic equations."); await l.say("B");
  const r = await l.say("Now teach me Newton's second law of motion");
  assert.match(l.calls[2].system, /PHYSICS/); assert.match(l.calls[2].system, /SI unit/); assert.equal(l.lesson!.subject, "physics"); assert.equal(l.lesson!.topic, "Newton's second law of motion");
  assert.equal(l.lesson!.stats.asked, 0, "stats reset for the new lesson"); assert.doesNotMatch(r.answer, /lesson>|"answer"/);
  assert.equal(l.lesson!.pending!.answer[0], "B"); assert.equal(l.lesson!.pending!.verified, false); assert.deepEqual(r.blocks.choices, ["A", "B", "C"], "a model-written multiple-choice question also gets tap-to-answer letters (never the key)");
});

test("model-written questions are graded by code against the hidden key on the next turn", async () => {
  const phys = (c: Call) => c.prompt.includes("CORRECT") ? "Yes: mass is measured in kilograms. Next idea." : `Newton's second law: $F=ma$.\nWhich quantity is measured in kilograms?\nA. Force  B. Mass  C. Acceleration\n<lesson>{"question":{"kind":"mcq","options":["Force","Mass","Acceleration"],"answer":["B"],"skill":"identify mass"}}</lesson>`;
  const l = lab(phys); await l.say("Teach me Newton's second law of motion"); const r = await l.say("mass");
  assert.match(l.calls[1].prompt, /GeoNaija checked it: CORRECT/); assert.equal(l.lesson!.stats.correct, 1); assert.deepEqual(l.events.map((e) => [e.subject, e.skill, e.correct]), [["Physics", "identify mass", true]]); assert.ok(r.answer.length > 0);
});

test("quality loop: a draft with a disclaimer / answer reveal / too many questions is regenerated once with the problems named; stray disclaimers never reach the student", async () => {
  let n = 0;
  const l = lab((c) => { n++; return n === 1 ? "⚠️ I could not independently confirm this answer.\n\nA quadratic equation is x squared. What is a?\nWhat is b?" : "A quadratic equation has an $x^2$ term, like $x^2=9$. Your turn."; });
  const r = await l.say("Teach me quadratic equations.");
  assert.equal(l.calls.length, 2); assert.match(l.calls[1].prompt, /broke these teaching rules/); assert.match(l.calls[1].prompt, /could not confirm/);
  assert.doesNotMatch(r.answer, /could not independently confirm|⚠️/);
  const stubborn = lab(() => "⚠️ I could not independently confirm this answer.\n\nA quadratic equation has an x² term."); const s = await stubborn.say("Teach me quadratic equations.");
  assert.doesNotMatch(s.answer, /could not independently confirm/, "last-resort stripping");
});

test("a solver answer for an equation GeoNaija solved exactly gets the exact facts and no second-model verification banner", async () => {
  const l = lab((c) => "Step 1: identify a=2, b=5, c=-3. Step 2: D = 49. Step 3: x = 1/2 or x = -3. Check: both satisfy the equation.");
  const o = new Orchestrator({ router: new AIRouter({ models: [M(1), M(2)], getProvider: (id) => ({ id, async generate(_m, req) { l.calls.push({ system: req.system ?? "", prompt: req.prompt }); return { text: "Step by step solution with D = 49.", inputTokens: 1, outputTokens: 1 }; } }) }), retrieve: async () => [], log: async () => {} });
  const r = await o.handle({ message: "Solve 2x² + 5x - 3 = 0" });
  assert.equal(r.classification.agent, "stem"); assert.equal(r.status, "OK"); assert.equal(l.calls.length, 1, "no verifier call"); assert.match(l.calls[0].prompt, /QUADRATIC FACTS/); assert.match(l.calls[0].prompt, /x = -3 ; x = 1\/2/); assert.doesNotMatch(r.answer, /could not independently confirm/);
});

test("a reply with no stored lesson (stateless client) still starts a sensible lesson instead of failing", async () => {
  const l = lab(PLAIN); const o = new Orchestrator({ router: new AIRouter({ models: [M(1)], getProvider: () => ({ id: "openai", async generate() { return { text: "Let's begin. Your turn.", inputTokens: 1, outputTokens: 1 }; } }) }), retrieve: async () => [], log: async () => {} });
  const r = await o.handle({ message: "Teach me photosynthesis", activity: "learn" });
  assert.equal(r.status, "OK"); assert.ok(r.blocks.lesson); assert.equal((r.blocks.lesson as LessonState).subject, "biology"); void l;
});

test("a plain factual question in Ask mode gets a direct answer, not a quiz; asking to be taught (or Learn mode) starts a lesson", async () => {
  const calls: Call[] = [];
  const router = new AIRouter({ models: [M(1)], getProvider: () => ({ id: "openai", async generate(_m, req) { calls.push({ system: req.system ?? "", prompt: req.prompt }); return { text: "Photosynthesis is how plants make food from light, water and carbon dioxide.", inputTokens: 1, outputTokens: 1 }; } }) });
  const o = new Orchestrator({ router, retrieve: async () => [], log: async () => {} });
  const direct = await o.handle({ message: "What is photosynthesis?", activity: "ask" });
  assert.equal(direct.classification.agent, "tutor"); assert.equal(direct.blocks.lesson, undefined, "no lesson state"); assert.doesNotMatch(calls[0].prompt, /TURN INSTRUCTIONS/); assert.doesNotMatch(direct.answer, /Your turn/);
  assert.match(calls[0].system, /patient, encouraging teacher/, "still the tutor persona");
  const lesson = await o.handle({ message: "Teach me photosynthesis", activity: "ask" }); assert.ok(lesson.blocks.lesson); assert.match(calls[1].prompt, /NEW LESSON/);
  const learn = await o.handle({ message: "What is photosynthesis?", activity: "learn" }); assert.ok(learn.blocks.lesson, "Learn mode always teaches");
});


test("beginner maths teaching protocol explicitly explains each factorisation transition", () => {
  assert.match(MATHEMATICS_EXPLANATION_PROTOCOL, /divide w² by w/i);
  assert.match(MATHEMATICS_EXPLANATION_PROTOCOL, /divide -84 by -7/i);
  assert.match(MATHEMATICS_EXPLANATION_PROTOCOL, /ONE mathematical line/i);
});

test("math quality review rejects compressed multi-line display equations for beginners", () => {
  const compressed = String.raw`We group the terms:
$$
(w² + 12w) + (-7w - 84) = 0 \\
w(w + 12) - 7(w + 12) = 0
$$`;
  const issues = reviewReply({
    text: compressed, level: "beginner", turn: "new_lesson",
    firstLesson: true, expectQuestion: false, bankWillAsk: false, revealKeys: [],
  });
  assert.ok(issues.some((issue) => issue.includes("ONE equation per display block")));
});

test("math quality review allows separately explained equation lines", () => {
  const clear = `First, group the first two terms:
$$w² + 12w$$
Both terms contain w. Divide each term by w:
$$w(w + 12)$$
Now group the last two terms:
$$-7w - 84$$
Both terms divide by -7:
$$-7(w + 12)$$`;
  const issues = reviewReply({
    text: clear, level: "beginner", turn: "new_lesson",
    firstLesson: true, expectQuestion: false, bankWillAsk: false, revealKeys: [],
  });
  assert.ok(!issues.some((issue) => issue.includes("ONE equation per display block")));
});
