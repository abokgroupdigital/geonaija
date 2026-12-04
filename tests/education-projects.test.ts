import { test } from "node:test";
import assert from "node:assert/strict";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import mammoth from "mammoth";
import { EMPTY_MASTERY, evaluateQuiz, updateMastery, weakestTopics } from "@/lib/education/mastery";
import { generateStudyPlan } from "@/lib/education/studyplan";
import { formatNaira, splitBudget } from "@/lib/travel/budget";
import { ProjectSpecSchema, paginateBullets, resolvePalette, THEMES, type ProjectSpec } from "@/lib/projects/schema";
import { buildPptx } from "@/lib/projects/pptx";
import { buildPdf } from "@/lib/projects/pdf";
import { buildDocx } from "@/lib/projects/docx";
import { extractHardLimits } from "@/lib/projects/analyze";
import { extractPages } from "@/lib/rag/ingest";

// ── mastery / quiz / study plan ─────────────────────────────────────────
test("mastery rises with good scores, falls with bad, streak and review interval adapt", () => {
  const now = new Date("2026-11-01T00:00:00Z");
  const a = updateMastery(EMPTY_MASTERY, { correct: 8, total: 10 }, now);
  assert.ok(Math.abs(a.mastery - 0.48) < 1e-9); assert.equal(a.streak, 1); assert.equal(a.level, "DEVELOPING");
  const b = updateMastery(a, { correct: 10, total: 10 }, now);
  assert.ok(b.mastery > a.mastery && b.mastery <= 1);
  const c = updateMastery(b, { correct: 1, total: 10 }, now);
  assert.ok(c.mastery < b.mastery); assert.equal(c.streak, 0);
  assert.ok(c.nextReviewAt.getTime() <= new Date(now.getTime() + 3 * 86_400_000).getTime());
  assert.throws(() => updateMastery(a, { correct: 11, total: 10 }));
  assert.throws(() => updateMastery(a, { correct: 0, total: 0 }));
});
test("quiz evaluation and weakest topics", () => {
  const r = evaluateQuiz([{ id: "1", topic: "A", answer: 1 }, { id: "2", topic: "A", answer: 2 }, { id: "3", topic: "B", answer: 0 }], { "1": 1, "2": 0, "3": 0 });
  assert.equal(r.correct, 2); assert.equal(r.percent, 67);
  assert.deepEqual(r.perTopic, [{ topic: "A", correct: 1, total: 2 }, { topic: "B", correct: 1, total: 1 }]);
  assert.equal(weakestTopics([{ topic: "x", mastery: 0.9 }, { topic: "y", mastery: 0.1 }], 1)[0].topic, "y");
});
test("study plan weights weak topics, reserves revision time, adds mocks, rejects bad input", () => {
  const now = new Date("2026-11-01T00:00:00Z");
  const plan = generateStudyPlan({ course: "Biology", examDate: new Date("2026-12-13T00:00:00Z"), now, hoursPerWeek: 10, topics: [{ name: "Cells", mastery: 0.9 }, { name: "Genetics", mastery: 0.1 }, { name: "Ecology" }] });
  assert.equal(plan.daysLeft, 42); assert.equal(plan.totalHours, 60);
  const learn = plan.phases[0].focus; const byName = Object.fromEntries(learn.map((f) => [f.topic, f.hours]));
  assert.ok(byName.Genetics > byName.Ecology && byName.Ecology > byName.Cells);
  assert.ok(Math.abs(learn.reduce((a, f) => a + f.hours, 0) - 45) < 0.5); // 75% of the time
  assert.equal(plan.phases.length, 2); assert.equal(plan.mockExams.length, 3);
  assert.ok(plan.mockExams.every((d) => d < "2026-12-13"));
  assert.throws(() => generateStudyPlan({ course: "x", examDate: new Date("2026-10-01"), now, hoursPerWeek: 5, topics: [{ name: "a" }] }), /future/);
  assert.throws(() => generateStudyPlan({ course: "x", examDate: new Date("2027-01-01"), now, hoursPerWeek: 0, topics: [{ name: "a" }] }));
  assert.throws(() => generateStudyPlan({ course: "x", examDate: new Date("2027-01-01"), now, hoursPerWeek: 5, topics: [] }));
  assert.doesNotMatch(JSON.stringify(plan), /guarantee an? [A-Z]/i);
});

// ── travel budget ───────────────────────────────────────────────────────
test("budget split always sums exactly and validates input", () => {
  for (const [total, days, style] of [[250_000, 4, "standard"], [99_999, 3, "budget"], [1_234_567, 7, "comfort"]] as const) {
    const b = splitBudget({ totalNaira: total, days, style });
    assert.equal(b.lines.reduce((a, l) => a + l.naira, 0) + b.contingencyNaira, total, `${total}`);
    assert.ok(b.lines.every((l) => l.naira >= 0));
  }
  assert.equal(splitBudget({ totalNaira: 250_000, days: 4 }).perDayNaira, 62_500);
  assert.ok(splitBudget({ totalNaira: 40_000, days: 5 }).warnings.length > 0);
  assert.throws(() => splitBudget({ totalNaira: 0, days: 3 })); assert.throws(() => splitBudget({ totalNaira: 1000, days: 0 })); assert.throws(() => splitBudget({ totalNaira: 1000, days: 2.5 }));
  assert.equal(formatNaira(250000), "₦250,000");
});

// ── project generation ──────────────────────────────────────────────────
const spec: ProjectSpec = ProjectSpecSchema.parse({
  title: "Solar Power for Rural Nigeria ₦ Impact", subtitle: "A feasibility study", author: "Ada Obi", institution: "University of Lagos", theme: "nigerian",
  branding: { primary: "#0A5C36", accent: "#D4A017", tagline: "Power every village" },
  sections: [
    { heading: "Introduction", body: "Rural electrification matters. ".repeat(10), bullets: Array.from({ length: 14 }, (_, i) => `Objective ${i + 1}`) },
    { heading: "Costs", table: { headers: ["Item", "Cost (₦)"], rows: [["Panel", "120,000"], ["Battery", "300,000"]] }, chart: { type: "bar", title: "Cost by item", labels: ["Panel", "Battery"], series: [{ name: "₦", values: [120000, 300000] }] } },
    { heading: "Conclusion", bullets: ["Solar is viable"] },
  ],
  references: ["Federal Ministry of Power (2023). Energy report."],
});

test("slide bullets are paginated to avoid crowded slides", () => {
  assert.deepEqual(paginateBullets(Array.from({ length: 14 }, (_, i) => String(i))).map((p) => p.length), [6, 6, 2]);
});
test("project spec validation rejects bad input; all nine themes resolve", () => {
  assert.equal(ProjectSpecSchema.safeParse({ title: "", sections: [] }).success, false);
  assert.equal(ProjectSpecSchema.safeParse({ title: "x", sections: [{ heading: "h" }], branding: { primary: "red" } }).success, false);
  assert.equal(THEMES.length, 9);
  for (const t of THEMES) assert.match(resolvePalette({ ...spec, theme: t, branding: {} }).primary, /^[0-9A-F]{6}$/);
  assert.equal(resolvePalette(spec).primary, "0A5C36");
});
test("PPTX is a valid file with cover, split slides, chart, references and Q&A", async () => {
  const buf = await buildPptx(spec);
  assert.equal(buf.subarray(0, 2).toString(), "PK");
  const zip = await JSZip.loadAsync(buf);
  const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f));
  // cover + 3 intro slides (14 bullets/6) + costs + chart + conclusion + references + Q&A = 9
  assert.equal(slides.length, 9);
  assert.ok(Object.keys(zip.files).some((f) => f.startsWith("ppt/charts/")), "native chart present");
  const all = (await Promise.all(slides.map((s) => zip.file(s)!.async("string")))).join(" ");
  for (const needle of ["Introduction", "Questions?", "References", "Power every village", "Panel"]) assert.ok(all.includes(needle), needle);
});
test("PPTX works for every theme", async () => {
  for (const t of THEMES) assert.ok((await buildPptx({ ...spec, theme: t, branding: {} })).length > 5000, t);
});
test("PDF is valid, paginated, branded, and survives non-Latin symbols like ₦", async () => {
  const buf = await buildPdf(spec);
  assert.equal(buf.subarray(0, 5).toString(), "%PDF-");
  const doc = await PDFDocument.load(buf);
  assert.ok(doc.getPageCount() >= 2); assert.equal(doc.getTitle(), spec.title); assert.equal(doc.getAuthor(), "Ada Obi");
  const long = ProjectSpecSchema.parse({ title: "Long", sections: Array.from({ length: 30 }, (_, i) => ({ heading: `S${i}`, body: "Lorem ipsum dolor sit amet. ".repeat(80) })) });
  assert.ok((await PDFDocument.load(await buildPdf(long))).getPageCount() > 10);
});
test("DOCX is valid and round-trips its text", async () => {
  const buf = await buildDocx(spec);
  assert.equal(buf.subarray(0, 2).toString(), "PK");
  const { value } = await mammoth.extractRawText({ buffer: buf });
  for (const needle of ["Solar Power", "Introduction", "Objective 14", "Panel", "Federal Ministry of Power"]) assert.ok(value.includes(needle), needle);
});

// ── assignment analysis + document extraction ───────────────────────────
test("hard limits are extracted deterministically from lecturer instructions", () => {
  const t = "The report should not exceed 20 pages. Present with a maximum of 12 slides. Use APA referencing. Around 3,000 words.";
  assert.deepEqual(extractHardLimits(t), { maxPages: 20, maxSlides: 12, maxWords: 3000, referencingStyle: "APA" });
  assert.deepEqual(extractHardLimits("Write something good."), {});
});
test("document extraction: text, csv (rows with headers), docx", async () => {
  assert.equal((await extractPages("txt", new TextEncoder().encode("hello world")))[0].text, "hello world");
  const csv = await extractPages("csv", new TextEncoder().encode("state,pop\nKano,13\nLagos,15"));
  assert.match(csv[0].text, /state=Kano; pop=13/);
  const docx = await extractPages("docx", new Uint8Array(await buildDocx(spec)));
  assert.match(docx[0].text, /Introduction/);
});

import { analyseCsv } from "@/lib/data/analyze";
test("CSV analysis: summaries, correlation, group comparison are computed deterministically", () => {
  const csv = "group,score,hours,note\nA,50,1,x\nA,55,2,y\nA,60,3,z\nB,70,4,x\nB,75,5,y\nB,80,6,z\n";
  const r = analyseCsv(csv, { groupBy: "group", compare: "score" });
  const score = r.summaries.find((s) => s.column === "score")!;
  assert.equal(score.mean, 65); assert.equal(score.n, 6);
  assert.ok(!r.summaries.some((s) => s.column === "note" || s.column === "group")); // non-numeric excluded
  const c = r.correlations.find((x) => x.a === "score" && x.b === "hours")!;
  assert.ok(c.r > 0.95);
  assert.deepEqual(r.groups!.map((g) => [g.group, g.mean]), [["A", 55], ["B", 75]]);
  assert.ok(r.test && r.test.p < 0.05);
  assert.throws(() => analyseCsv("a,b\n"), /no data rows/);
  assert.throws(() => analyseCsv(csv, { groupBy: "nope", compare: "score" }), /column names/);
});

import { buildLifeScenarios, lifeTitle, type LifeState } from "@/lib/games/life";
test("GeoNaija Life: every scenario has exactly one correct state, derived from the data", () => {
  const mk = (name: string, o: Partial<LifeState> = {}): LifeState => ({ name, mainCrops: [], keySectors: [], touristAttractions: [], resources: [], ...o });
  const states = [
    mk("A", { mainCrops: ["Cocoa"], resources: [{ name: "Gold" }] }), mk("B", { mainCrops: ["Yam"], touristAttractions: ["Zuma Rock"] }),
    mk("C", { keySectors: ["Mining"] }), mk("D"), mk("E"), mk("F", { mainCrops: ["Cocoa"] }), mk("G"), mk("H"),
  ];
  let seed = 7; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const sc = buildLifeScenarios(states, 10, rng);
  assert.ok(sc.length >= 4);
  for (const s of sc) {
    assert.equal(s.options.length, 4); assert.equal(new Set(s.options).size, 4); assert.ok(s.options.includes(s.answer));
    const holders = (v: string) => states.filter((st) => [...st.mainCrops, ...st.keySectors, ...st.touristAttractions, ...st.resources.map((r) => r.name)].some((x) => s.prompt.includes(x) && x === v));
    // the only option that has the prompt's value must be the answer
    const value = [...new Set(states.flatMap((st) => [...st.mainCrops, ...st.keySectors, ...st.touristAttractions, ...st.resources.map((r) => r.name)]))].find((v) => s.prompt.includes(v))!;
    const withValue = s.options.filter((o) => holders(value).some((h) => h.name === o));
    assert.deepEqual(withValue, [s.answer], s.prompt);
  }
  assert.deepEqual(buildLifeScenarios(states.slice(0, 3)), []);
  assert.equal(lifeTitle(10, 10), "National Planner"); assert.equal(lifeTitle(1, 10), "Fresh Arrival");
});

import { buildQuizQuestions, stateLabel, type QuizState } from "@/lib/games/quiz";
test("quiz builder: 4 distinct options, exactly one correct, no ambiguous resource answers, FCT wording", () => {
  const mk = (i: number, o: Partial<QuizState> = {}): QuizState => ({ id: `s${i}`, name: `S${i}`, capital: `Cap${i}`, geopoliticalZone: ["NORTH_WEST", "SOUTH_EAST", "SOUTH_WEST", "NORTH_EAST"][i % 4], dateCreated: `${1960 + (i % 5)}`, governorName: `Gov${i}`, resources: [{ name: `Res${i % 3}` }, { name: `Extra${i}` }], ...o });
  const states = Array.from({ length: 12 }, (_, i) => mk(i));
  states.push(mk(99, { name: "Federal Capital Territory", capital: "Abuja" }));
  let seed = 1; const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let run = 0; run < 50; run++) {
    const qs = buildQuizQuestions(states, 200, rng);
    assert.ok(qs.length > 20);
    for (const q of qs) {
      assert.equal(q.options.length, 4); assert.equal(new Set(q.options.map((o) => o.toLowerCase())).size, 4, q.question);
      assert.equal(q.options.filter((o) => o === q.correctAnswer).length, 1);
      if (q.category === "Natural Resources") { const st = states.find((s) => s.name === q.stateName)!; assert.deepEqual(q.options.filter((o) => st.resources.some((r) => r.name === o)), [q.correctAnswer], q.question); }
      assert.doesNotMatch(q.question, /Territory State/);
    }
  }
  assert.equal(stateLabel("Lagos"), "Lagos State"); assert.equal(stateLabel("Federal Capital Territory"), "Federal Capital Territory");
  assert.deepEqual(buildQuizQuestions(states.slice(0, 3)), []);
});

test("GeoNaija Life still works with sparse data (only capital + zone filled in)", () => {
  const zones = ["NORTH_WEST", "SOUTH_EAST", "SOUTH_WEST", "NORTH_EAST", "NORTH_CENTRAL", "SOUTH_SOUTH"];
  const states: LifeState[] = Array.from({ length: 12 }, (_, i) => ({ name: `State${i}`, capital: `Cap${i}`, geopoliticalZone: zones[i % 6], mainCrops: [], keySectors: [], touristAttractions: [], resources: [] }));
  const sc = buildLifeScenarios(states, 10);
  assert.equal(sc.length, 10);
  for (const s of sc) {
    assert.equal(new Set(s.options).size, 4);
    if (s.persona === "Civil servant") { const cap = /posted to (\w+)\./.exec(s.prompt)![1]; assert.equal(states.find((x) => x.capital === cap)!.name, s.answer); }
    if (s.persona === "Teacher") { const zone = zones.find((z) => s.prompt.includes(z.split("_").map((w) => w[0] + w.slice(1).toLowerCase()).join(" ")))!; assert.deepEqual(s.options.filter((o) => states.find((x) => x.name === o)!.geopoliticalZone === zone), [s.answer]); }
  }
});
