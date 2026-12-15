import { test } from "node:test";
import assert from "node:assert/strict";
import { LGAS, NEIGHBOURS, CENSUS_2006 } from "../prisma/state-geography";
import { LGA_COUNTS, NIGERIA_POPULATION } from "../lib/state-facts";
import { STATE_PROFILES } from "../prisma/state-profiles";
import { nasarawa } from "../prisma/state-profiles/nasarawa";
import fs from "node:fs";
import { allReferences, areaTerms, buildFaqs, buildJsonLd, buildStateSeo, generatedFaqs, joinList, landAreaNote, populationNote, publishedLgas, type GeoRecord } from "../lib/state-geography";

test("every state's LGA list matches its constitutional count; 774 in total, no duplicates; FCT has its 6 Area Councils", () => {
  assert.deepEqual(Object.keys(LGAS).sort(), Object.keys(LGA_COUNTS).sort());
  let total = 0;
  for (const [name, count] of Object.entries(LGA_COUNTS)) {
    const l = LGAS[name];
    assert.equal(l.length, count, `${name}: ${l.length} listed, expected ${count}`);
    assert.equal(new Set(l).size, l.length, `${name} has a duplicate LGA`);
    total += l.length;
  }
  assert.equal(total, 774);
  assert.deepEqual(LGAS["Federal Capital Territory"], ["Abaji", "Bwari", "Gwagwalada", "Kuje", "Kwali", "Municipal Area Council"]);
  assert.equal(areaTerms("Federal Capital Territory").many, "Area Councils");
  assert.equal(areaTerms("Kogi").short, "LGAs");
});

test("neighbouring states: only real names, never itself, and symmetric (if A borders B then B borders A)", () => {
  assert.deepEqual(Object.keys(NEIGHBOURS).sort(), Object.keys(LGA_COUNTS).sort());
  for (const [a, list] of Object.entries(NEIGHBOURS)) {
    assert.ok(list.length > 0, `${a} has no neighbours`);
    assert.equal(new Set(list).size, list.length);
    for (const b of list) {
      assert.ok(b in LGA_COUNTS, `${a}: unknown neighbour ${b}`);
      assert.notEqual(a, b);
      assert.ok(NEIGHBOURS[b].includes(a), `${a} lists ${b} but ${b} does not list ${a}`);
    }
  }
  assert.deepEqual(NEIGHBOURS.Nasarawa, ["Kaduna", "Plateau", "Taraba", "Benue", "Kogi", "Federal Capital Territory"]);
});

test("profile files only describe LGAs that exist, with every headquarters filled in deliberately", () => {
  for (const p of STATE_PROFILES) for (const l of p.lgas ?? []) assert.ok(LGAS[p.stateName]?.includes(l.name), `${p.stateName}: unknown LGA ${l.name}`);
  assert.equal(nasarawa.lgas?.length, 13);
  const hq = Object.fromEntries(nasarawa.lgas!.map((l) => [l.name, l.headquarters]));
  assert.deepEqual(hq, { Akwanga: "Akwanga", Awe: "Awe", Doma: "Doma", Karu: "New Karu", Keana: "Keana", Keffi: "Keffi", Kokona: "Garaku", Lafia: "Lafia", Nasarawa: "Nasarawa", "Nasarawa Eggon": "Nasarawa Eggon", Obi: "Obi", Toto: "Toto", Wamba: "Wamba" });
  assert.match(nasarawa.editorialNotes!, /Karu/); // the uncertain headquarters is flagged for an editor
  assert.ok(!JSON.stringify(nasarawa).includes("2,632,239") || /NOT published/.test(nasarawa.editorialNotes!), "the untraceable projection must not be presented as data");
  assert.notEqual(nasarawa.population?.value, 2632239);
});

const base: GeoRecord = {
  name: "Nasarawa", capital: "Lafia", geopoliticalZone: "NORTH_CENTRAL", dateCreated: "October 1, 1996", population: 1869377, landAreaKm2: 27117,
  slogan: "Home of Solid Minerals", lgaCount: 13, senatorialDistricts: 3, governorName: "Abdullahi Audu Sule", governorTitle: "Engr.", governorParty: "APC", governorAssumedOffice: "2019-05-29T00:00:00.000Z",
  governorProfile: null, governorPhotoUrl: null, governorPhotoCredit: null, governorPhotoLicense: null, governorPhotoSourceUrl: null, governorPhotoStatus: "NONE", governorPhotoFor: null,
  history: "h", tourismOverview: null, touristAttractions: ["Farin Ruwa Falls", "Wasa Tunnel", "Keana salt lake"], agricultureOverview: null, mainCrops: ["Yam", "Rice", "Sesame"],
  investmentOverview: null, keySectors: ["Agro-processing", "Livestock"], infrastructureOverview: null, notableInstitutions: ["Federal University of Lafia"],
  contactAddress: null, contactPhone: null, contactEmail: null, imageUrl: null, imageCredit: null, imageLicense: null, imageSourceUrl: null, imageStatus: "NONE",
  resources: [{ id: 1, name: "Barytes, salt and tin", type: "MINERAL", description: null, locationWithinState: null, imageUrl: null, imageCredit: null }], places: [],
  populationYear: 2006, populationBasis: "CENSUS", populationSource: "National Population Commission of Nigeria, 2006 Population and Housing Census", populationVerifiedAt: null,
  majorTowns: nasarawa.majorTowns, neighbouringStates: nasarawa.neighbouringStates,
  lgas: nasarawa.lgas!.map((l, i) => ({ name: l.name, headquarters: l.headquarters ?? null, note: l.note ?? null, isPublished: true, sortOrder: i })), faqs: [], references: [],
};

test("Nasarawa SEO title and description are exactly as specified", () => {
  const seo = buildStateSeo(base);
  assert.equal(seo.title, "List of 13 LGAs in Nasarawa State, Capitals & Major Towns (2026)");
  assert.equal(seo.description, "Full list of the 13 Local Government Areas in Nasarawa State, their headquarters, major towns, neighbouring states and frequently asked questions.");
  assert.ok(seo.description.length <= 160);
});

test("SEO text never promises data a profile does not have; the FCT says Area Councils", () => {
  const noHq = buildStateSeo({ ...base, name: "Kogi", lgaCount: 21, majorTowns: [], lgas: [{ name: "Lokoja", headquarters: null, note: null, isPublished: true, sortOrder: 0 }] });
  assert.ok(!/headquarters|Capitals|major towns|Major Towns/.test(`${noHq.title} ${noHq.description}`), `${noHq.title} / ${noHq.description}`);
  const none = buildStateSeo({ ...base, lgas: [], lgaCount: null });
  assert.match(none.title, /Nasarawa State: Capital, Governor, Population & Facts \(2026\)/);
  const fct = buildStateSeo({ ...base, name: "Federal Capital Territory", capital: "Abuja", lgaCount: 6, lgas: LGAS["Federal Capital Territory"].map((n, i) => ({ name: n, headquarters: null, note: null, isPublished: true, sortOrder: i })), majorTowns: [], neighbouringStates: ["Kaduna"] });
  assert.match(fct.title, /^List of 6 Area Councils in the Federal Capital Territory \(FCT\)/);
  assert.ok(!/36|Local Government Areas in the Federal/.test(`${fct.title} ${fct.description}`));
});

test("Nasarawa FAQ: the eight requested questions, answered from the record (including the governor's full name)", () => {
  const faqs = buildFaqs(base);
  assert.deepEqual(faqs.map((f) => f.question), [
    "What is Nasarawa State known for?", "How many Local Government Areas are in Nasarawa State?", "What is the capital of Nasarawa State?", "When was Nasarawa State created?",
    "Who is the governor of Nasarawa State?", "Which states share boundaries with Nasarawa State?", "What are the major agricultural products of Nasarawa State?", "What are the major tourist attractions in Nasarawa State?",
  ]);
  const a = Object.fromEntries(faqs.map((f) => [f.question, f.answer]));
  assert.match(a["How many Local Government Areas are in Nasarawa State?"], /13 Local Government Areas \(LGAs\)\. They are Akwanga, Awe, Doma, Karu/);
  assert.equal(a["What is the capital of Nasarawa State?"], "The capital of Nasarawa State is Lafia.");
  assert.equal(a["When was Nasarawa State created?"], "Nasarawa State was created on 1 October 1996.");
  assert.match(a["Who is the governor of Nasarawa State?"], /Engr\. Abdullahi Audu Sule \(APC\), who took office on 29 May 2019/);
  assert.match(a["Which states share boundaries with Nasarawa State?"], /Kaduna, Plateau, Taraba, Benue, Kogi and Federal Capital Territory\./);
  assert.match(a["What is Nasarawa State known for?"], /“Home of Solid Minerals”/);
});

test("FAQ: a question with no data behind it is left out, not invented; the FCT is described as administered by a Minister", () => {
  const sparse = generatedFaqs({ ...base, mainCrops: [], touristAttractions: [], neighbouringStates: [], governorName: null, slogan: null, resources: [], keySectors: [] });
  assert.deepEqual(sparse.map((f) => f.question), ["How many Local Government Areas are in Nasarawa State?", "What is the capital of Nasarawa State?", "When was Nasarawa State created?"]);
  const fct = generatedFaqs({ ...base, name: "Federal Capital Territory", capital: "Abuja", lgaCount: 6, governorName: "A. Minister", governorTitle: null, governorParty: null, lgas: [] });
  assert.ok(fct.some((f) => f.question === "Who administers the Federal Capital Territory?" && /Minister appointed by the President/.test(f.answer)));
  assert.ok(fct.some((f) => /How many Area Councils are in the Federal Capital Territory/.test(f.question) && /6 Area Councils/.test(f.answer)));
});

test("editor-written FAQs replace the generated answer to the same question and are added otherwise; unpublished ones are ignored", () => {
  const faqs = buildFaqs({ ...base, faqs: [
    { question: "what is the capital of nasarawa state", answer: "Lafia, the seat of government.", isPublished: true, sortOrder: 1 },
    { question: "Is Nasarawa near Abuja?", answer: "Yes.", isPublished: true, sortOrder: 2 },
    { question: "Hidden?", answer: "x", isPublished: false, sortOrder: 3 },
  ] });
  assert.equal(faqs.find((f) => /capital/.test(f.question))?.answer, "Lafia, the seat of government.");
  assert.equal(faqs.length, 9);
  assert.equal(faqs.at(-1)?.question, "Is Nasarawa near Abuja?");
  assert.equal(new Set(faqs.map((f) => f.question.toLowerCase())).size, faqs.length);
});

test("structured data: breadcrumbs, place and an FAQPage that is exactly the visible FAQ", () => {
  const faqs = buildFaqs(base);
  const ld = buildJsonLd(base, "https://geonaija.com", faqs);
  const round = JSON.parse(JSON.stringify(ld));
  const types = round["@graph"].map((n: { "@type": string }) => n["@type"]);
  assert.deepEqual(types, ["BreadcrumbList", "AdministrativeArea", "FAQPage"]);
  const bc = round["@graph"][0].itemListElement;
  assert.deepEqual(bc.map((i: { name: string }) => i.name), ["Home", "States", "Nasarawa State"]);
  assert.equal(bc[2].item, "https://geonaija.com/states/Nasarawa");
  const q = round["@graph"][2].mainEntity;
  assert.deepEqual(q.map((x: { name: string }) => x.name), faqs.map((f) => f.question));
  assert.deepEqual(q.map((x: { acceptedAnswer: { text: string } }) => x.acceptedAnswer.text), faqs.map((f) => f.answer));
  const fctLd = JSON.parse(JSON.stringify(buildJsonLd({ ...base, name: "Federal Capital Territory" }, "https://geonaija.com", [])));
  assert.ok(!fctLd["@graph"].some((n: { "@type": string }) => n["@type"] === "FAQPage"));
  assert.equal(fctLd["@graph"][0].itemListElement[2].item, "https://geonaija.com/states/Federal%20Capital%20Territory");
});

test("population and land area always say what they are; an unlabelled figure is never called current", () => {
  assert.equal(populationNote(base), "2006 census · National Population Commission of Nigeria");
  assert.equal(populationNote({ ...base, populationBasis: "PROJECTION", populationYear: 2019 }), "2019 projection · National Population Commission of Nigeria");
  assert.equal(populationNote({ ...base, populationVerifiedAt: "2026-12-01T00:00:00.000Z" }), "2006 census · National Population Commission of Nigeria · checked December 2026");
  assert.equal(populationNote({ ...base, populationBasis: null, populationYear: null }), "Reference year and source being confirmed");
  assert.equal(landAreaNote({ landAreaSource: null, landAreaVerifiedAt: null }), "Source being confirmed");
  assert.ok(Math.abs(Object.values(CENSUS_2006).reduce((a, b) => a + b, 0) - 140431790) < 1e6); // the 2006 total is about 140 million
});

test("national population is shown as a 230M+ estimate, not summed from 2006 state counts", () => {
  assert.ok(NIGERIA_POPULATION.value >= 230_000_000);
  assert.equal(NIGERIA_POPULATION.display, "230M+");
  assert.equal(NIGERIA_POPULATION.basis, "ESTIMATE");
});

test("references: standard sources on every profile, state-specific ones first, no duplicates", () => {
  const refs = allReferences({ ...base, references: [{ label: "Nasarawa State Government", publisher: null, url: "https://nasarawastate.gov.ng", accessedOn: null, sortOrder: 0 }] });
  assert.equal(refs[0].label, "Nasarawa State Government");
  assert.ok(refs.some((r) => /Constitution/.test(r.label)) && refs.some((r) => /2006 Population/.test(r.label)));
  assert.equal(new Set(refs.map((r) => r.label)).size, refs.length);
  assert.equal(joinList(["A", "B", "C"]), "A, B and C");
  assert.deepEqual(publishedLgas({ ...base, lgas: [{ name: "B", headquarters: null, note: null, isPublished: false, sortOrder: 0 }, { name: "A", headquarters: null, note: null, isPublished: true, sortOrder: 1 }] }).map((l) => l.name), ["A"]);
});

test("seed: a population quoted in a state's text equals its stored figure (no state contradicts itself); Akwa Ibom no longer carries Adamawa's count", () => {
  const seed = fs.readFileSync("prisma/seed.ts", "utf8");
  const blocks = seed.split(/\n  \{\n    id: "NG-/).slice(1);
  assert.equal(blocks.length, 37);
  const pops = new Map<string, number>();
  for (const b of blocks) {
    const name = /name: "([^"]+)"/.exec(b)![1];
    const pop = Number(/population: (\d+)/.exec(b)![1]);
    pops.set(name, pop);
    for (const m of b.matchAll(/census[^.]{0,40}?(?:was|is|recorded)\s+(\d{1,3}(?:,\d{3})+)/g)) assert.equal(Number(m[1].replace(/,/g, "")), pop, `${name}: text says ${m[1]} but the stored population is ${pop}`);
  }
  assert.equal(pops.get("Akwa Ibom"), 3902051);
  assert.equal(CENSUS_2006.Adamawa, 3178950);
  assert.notEqual(pops.get("Akwa Ibom"), pops.get("Adamawa"));
});

test("the FCT description says 'the Federal Capital Territory'", () => {
  const fct = buildStateSeo({ ...base, name: "Federal Capital Territory", capital: "Abuja", lgaCount: 6, lgas: LGAS["Federal Capital Territory"].map((n, i) => ({ name: n, headquarters: null, note: null, isPublished: true, sortOrder: i })), majorTowns: [] });
  assert.equal(fct.description, "Full list of the 6 Area Councils in the Federal Capital Territory, neighbouring states and frequently asked questions.");
});
