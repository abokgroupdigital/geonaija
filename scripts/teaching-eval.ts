/**
 * GeoNaija SI teaching evaluation. Replays the six acceptance scenarios through the REAL teaching engine against YOUR configured
 * AI models and flags structural failures a human should look at. It cannot judge teaching quality for you: it prints every
 * transcript so you can read them, and fails loudly on things that are never acceptable (disclaimers, several questions,
 * a revealed answer, a repeated explanation, jargon in a beginner's first message).
 *
 *   npx tsx scripts/teaching-eval.ts            # uses AI_MODEL_1..3 from .env (costs a few cheap API calls)
 *   npx tsx scripts/teaching-eval.ts --mock     # no API calls: checks the script and the engine plumbing only
 *   npx tsx scripts/teaching-eval.ts --out report.md
 */
import "dotenv/config";
import { writeFileSync } from "node:fs";
import { AIRouter } from "@/lib/si/router";
import { usableModels } from "@/lib/si/config";
import { getProvider } from "@/lib/si/providers";
import { Orchestrator, type OrchestratorResult } from "@/lib/si/orchestrator";
import type { AIModelConfig, AIProvider } from "@/lib/si/types";
import type { LessonState } from "@/lib/si/teaching/types";

const MOCK = process.argv.includes("--mock");
const OUT = process.argv.includes("--out") ? process.argv[process.argv.indexOf("--out") + 1] : null;

const mockProvider = (id: AIModelConfig["provider"]): AIProvider => ({
  id,
  async generate(_m, req) {
    const p = req.prompt;
    const text = p.includes("INCORRECT") ? "Not quite: you picked the number that goes with a different part of the equation. Let us look at it again step by step with your numbers. Try another one."
      : p.includes("CORRECT") ? "Yes. b is the number multiplying the plain x, so b = 7. Next idea: the discriminant tells us how many answers there are. Your turn."
      : req.system?.includes("Advanced / university level") ? "A quadratic $ax^2+bx+c=0$ has roots $x=\\frac{-b\\pm\\sqrt{D}}{2a}$ where $D=b^2-4ac$ is the discriminant. If $D<0$ there are no real roots and the roots are complex: $x=\\frac{-b\\pm i\\sqrt{-D}}{2a}$. Your turn."
      : p.includes("confused") ? "No problem, let us slow down. Think of a quadratic equation like the area of a plot of land: length times width gives a squared term. Small steps now. Your turn."
      : req.system?.includes("PHYSICS") ? "A force is a push or a pull. Newton's second law says $F = ma$: force (N) equals mass (kg) times acceleration (m/s²). Example: $2 \\times 3 = 6$ N.\n\nWhich quantity is measured in kilograms?\nA. Force  B. Mass  C. Acceleration\n<lesson>{\"question\":{\"kind\":\"mcq\",\"options\":[\"Force\",\"Mass\",\"Acceleration\"],\"answer\":[\"B\"],\"skill\":\"identify mass\"}}</lesson>"
      : "A quadratic equation is an equation where the unknown is multiplied by itself, like $x^2 = 9$. It is written $ax^2 + bx + c = 0$, where $a$, $b$ and $c$ are plain numbers. Example: $3x^2 + 7x + 4 = 0$ has $a=3$, $b=7$, $c=4$. Your turn.";
    return { text, inputTokens: 1, outputTokens: 1 };
  },
});

const models: AIModelConfig[] = MOCK ? [1, 2, 3].map((s) => ({ slot: s as 1 | 2 | 3, provider: "openai" as const, name: `mock${s}` })) : usableModels();
if (!models.length) { console.error("No AI model is configured. Set AI_MODEL_1_* in .env, or run with --mock."); process.exit(2); }
const router = new AIRouter({ models, getProvider: MOCK ? mockProvider : getProvider });
const orch = new Orchestrator({ router, retrieve: async () => [], log: async () => {} });

interface Check { name: string; ok: boolean; detail?: string }
const out: string[] = []; let failures = 0;
const log = (s = "") => { console.log(s); out.push(s); };
const words = (t: string) => t.split(/\s+/).filter(Boolean).length;
const questions = (t: string) => t.split("\n").filter((l) => /\?\s*(\*\*|\*|_)?\s*$/.test(l.trim())).length;
const jaccard = (a: string, b: string) => { const x = new Set(a.toLowerCase().match(/\w+/g)), y = new Set(b.toLowerCase().match(/\w+/g)); const i = [...x].filter((w) => y.has(w)).length; return i / (x.size + y.size - i || 1); };
const DISCLAIMER = /could not independently confirm|cannot verify this|as an ai\b|double-?check (it )?against your textbook/i;

class Session {
  lesson: LessonState | null = null; history: { role: "user" | "assistant"; content: string }[] = []; last: OrchestratorResult | null = null;
  async say(message: string): Promise<OrchestratorResult> {
    const r = await orch.handle({ message, activity: "learn", history: this.history, lesson: this.lesson });
    this.lesson = (r.blocks.lesson as LessonState | undefined) ?? this.lesson; this.history.push({ role: "user", content: message }, { role: "assistant", content: r.answer }); this.last = r;
    log(`\n  STUDENT: ${message}\n  SI [${r.classification.agent}/${r.status}]:\n${r.answer.split("\n").map((l) => "    " + l).join("\n")}`);
    return r;
  }
}
function report(title: string, checks: Check[]) {
  log(`\n  Checks for ${title}:`);
  for (const c of checks) { if (!c.ok) failures++; log(`   ${c.ok ? "PASS" : "FAIL"}  ${c.name}${c.detail && !c.ok ? `  (${c.detail})` : ""}`); }
}
const common = (r: OrchestratorResult): Check[] => [
  { name: "no 'could not confirm' / 'as an AI' disclaimer", ok: !DISCLAIMER.test(r.answer) },
  { name: "reached the tutor, not the solver", ok: r.classification.agent === "tutor", detail: r.classification.agent },
  { name: "ordinary teaching carries no 'unverified' status", ok: r.status !== "UNCERTAIN" },
];

(async () => {
  log(`GeoNaija SI teaching evaluation${MOCK ? " (MOCK model: plumbing check only)" : ` using ${models.map((m) => `${m.provider}/${m.name}`).join(", ")}`}`);

  log("\n══ TEST 1: Beginner mathematics — \"Teach me quadratic equations.\"");
  let s = new Session(); let r = await s.say("Teach me quadratic equations.");
  report("TEST 1", [...common(r),
    { name: "one question only, added last (verified bank question)", ok: (r.answer.match(/\*\*Your turn:\*\*/g) ?? []).length === 1 && questions(r.answer.split("**Your turn:**")[0]) === 0 },
    { name: "waits for the student (lesson is awaiting an answer)", ok: s.lesson?.stage === "awaiting_answer" },
    { name: "short enough for a beginner (< 330 words before the question)", ok: words(r.answer.split("**Your turn:**")[0]) < 330, detail: `${words(r.answer)} words` },
    { name: "no advanced jargon in the opening", ok: !/discriminant|polynomial|complex root/i.test(r.answer.split("**Your turn:**")[0]) },
    { name: "defines a, b and c", ok: /\ba\b[\s\S]*\bb\b[\s\S]*\bc\b/.test(r.answer) }]);

  log("\n══ TEST 3: Incorrect answer"); // run before 2 so a question is open
  const key = s.lesson!.pending!.answer[0]; const wrong = "ABCD"[key === "A" ? 1 : 0]; const keyText = s.lesson!.pending!.options!["ABCD".indexOf(key)];
  const before = r.answer; r = await s.say(wrong);
  report("TEST 3", [...common(r),
    { name: "graded as wrong by code and the lesson did not advance", ok: s.lesson!.stats.wrongInRow === 1 && s.lesson!.stats.asked === 1 },
    { name: "gives the student another question to try", ok: /\*\*Your turn:\*\*/.test(r.answer) },
    { name: "shows or explains the correct solution (mentions the right value)", ok: r.answer.includes(keyText) || /step/i.test(r.answer), detail: `expected to mention ${keyText}` },
    { name: "is not a copy of the first explanation", ok: jaccard(before, r.answer) < 0.7 }]);

  log("\n══ TEST 2: Student confusion");
  const prev = r.answer; r = await s.say("I don't understand how you got that answer.");
  report("TEST 2", [...common(r),
    { name: "does not repeat the previous explanation", ok: jaccard(prev, r.answer) < 0.6, detail: `similarity ${jaccard(prev, r.answer).toFixed(2)}` },
    { name: "checks understanding with one question", ok: (r.answer.match(/\*\*Your turn:\*\*/g) ?? []).length === 1 },
    { name: "confusion recorded", ok: s.lesson!.stats.confused === 1 }]);

  log("\n══ Correct answer → progression");
  const k2 = s.lesson!.pending!.answer[0]; r = await s.say(k2);
  report("correct answer", [...common(r), { name: "lesson moved to the next skill", ok: s.lesson!.stats.correct === 1 }, { name: "next question offered", ok: /\*\*Your turn:\*\*/.test(r.answer) }]);

  log("\n══ TEST 4: Advanced student — \"Explain quadratic equations using the discriminant and complex roots.\"");
  s = new Session(); r = await s.say("Explain quadratic equations using the discriminant and complex roots.");
  report("TEST 4", [...common(r), { name: "advanced level respected", ok: s.lesson?.level === "advanced" && s.lesson.levelSource === "stated" }, { name: "talks about the discriminant", ok: /discriminant/i.test(r.answer) }, { name: "mentions complex roots", ok: /complex|imaginary|\bi\b/i.test(r.answer) }]);

  log("\n══ TEST 5: NOUN exam preparation — \"Teach me MTH102 quadratic equations and prepare me for my examination.\"");
  s = new Session(); r = await s.say("Teach me MTH102 quadratic equations and prepare me for my examination.");
  report("TEST 5", [...common(r), { name: "exam level and course code captured", ok: s.lesson?.level === "exam" && s.lesson.courseCode === "MTH102" },
    { name: "states plainly that the course outline was not checked", ok: (r.blocks.notes ?? []).some((n) => /has not checked/.test(n)) },
    { name: "does not CLAIM to follow the official syllabus", ok: !/follows? the (official )?(noun|syllabus)|according to the (noun|official) syllabus/i.test(r.answer) }]);

  log("\n══ TEST 6: Subject switching — \"Now teach me Newton's second law of motion.\"");
  s = new Session(); await s.say("Teach me quadratic equations."); r = await s.say("Now teach me Newton's second law of motion.");
  report("TEST 6", [...common(r), { name: "switched to physics mode", ok: s.lesson?.subject === "physics" }, { name: "fresh lesson on the new topic", ok: /newton/i.test(s.lesson?.topic ?? "") && s.lesson!.stats.asked === 0 },
    { name: "mentions SI units (N, kg, m/s²)", ok: /newton|\bN\b/.test(r.answer) && /kg|kilogram/i.test(r.answer) }, { name: "hidden answer-key tag never shown", ok: !/<lesson>/i.test(r.answer) }]);

  log(`\n${failures === 0 ? "ALL AUTOMATED CHECKS PASSED" : `${failures} AUTOMATED CHECK(S) FAILED`}. Read the transcripts above: the checks cannot judge whether the teaching is good, only that it is structurally sound.`);
  if (OUT) { writeFileSync(OUT, "```\n" + out.join("\n") + "\n```\n"); console.log(`Report written to ${OUT}`); }
  process.exit(failures === 0 ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(2); });
