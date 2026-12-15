import { test } from "node:test";
import assert from "node:assert/strict";
import { coverageReport, planImport, type PlaceLite, type StateLite } from "../lib/images/photo-import";
import { governmentHouseContext, houseSearchName } from "../lib/images/fetcher";
import { pickBest, queriesFor, type Candidate } from "../lib/images/commons";
import { buildProfile, houseLabel, type StateRecord } from "../lib/state-profile";

const st = (name: string, over: Partial<StateLite> = {}): StateLite => ({ id: name, name, governorName: `Gov of ${name}`, governorPhotoUrl: null, governorPhotoStatus: "NONE", governorPhotoFor: null, governmentHousePhotoUrl: null, governmentHousePhotoStatus: "NONE", touristAttractions: ["Zuma Rock"], notableInstitutions: ["Bayero University Kano"], ...over });
const states = [st("Kano"), st("Federal Capital Territory", { governorName: "Nyesom Wike" }), st("Ondo", { governorName: null }),
  st("Lagos", { governorPhotoUrl: "/images/governors/lagos.jpg", governorPhotoStatus: "APPROVED", governorPhotoFor: "Gov of Lagos", governmentHousePhotoUrl: "/images/government-houses/lagos.jpg", governmentHousePhotoStatus: "APPROVED" })];
const places: PlaceLite[] = [{ stateId: "Kano", kind: "UNIVERSITY", name: "Bayero University Kano", imageUrl: null, imageStatus: "NONE" }];
const ok = { fileExists: () => true };
const good = { credit: "Own", license: "Own work" };

test("import: governors, Government Houses, attractions and universities are each planned with the right folder", () => {
  const plan = planImport({
    governors: { Kano: { file: "kano.jpg", ...good }, "federal capital territory": { file: "fct-minister.jpg", ...good } },
    governmentHouses: { Kano: { file: "kano.jpg", ...good, source: "https://commons.wikimedia.org/wiki/File:K.jpg" } },
    attractions: [{ state: "Kano", name: "zuma rock", file: "zuma.jpg", ...good }],
    universities: [{ state: "Kano", name: "Bayero University Kano", file: "buk.jpg", ...good }],
  }, states, places, ok);
  assert.deepEqual(plan.map((p) => p.action), ["save", "save", "save", "save", "save"]);
  const urls = plan.map((p) => (p.action === "save" ? p.url : ""));
  assert.deepEqual(urls, ["/images/governors/kano.jpg", "/images/governors/fct-minister.jpg", "/images/government-houses/kano.jpg", "/images/places/zuma.jpg", "/images/places/buk.jpg"]);
});

test("import: nothing is saved without credit + licence, an allowed address, an existing file, a real state/name", () => {
  const why = (m: Parameters<typeof planImport>[0], fileExists = true) => planImport(m, states, places, { fileExists: () => fileExists }).map((p) => (p.action === "save" ? "save" : p.action + ": " + p.reason));
  assert.match(why({ governors: { Kano: { file: "k.jpg", credit: "x" } } })[0], /needs a credit and a licence/);
  assert.match(why({ governmentHouses: { Atlantis: { file: "k.jpg", ...good } } })[0], /No state named/);
  assert.match(why({ governors: { Ondo: { file: "k.jpg", ...good } } })[0], /No governor name/);
  assert.match(why({ governmentHouses: { Kano: { url: "http://insecure/x.jpg", ...good } } })[0], /Not an allowed image address/);
  assert.match(why({ governmentHouses: { Kano: { file: "../../etc/passwd.jpg", ...good } } })[0], /Not an allowed image address/);
  assert.match(why({ governmentHouses: { Kano: { file: "k.jpg", ...good } } }, false)[0], /File not found: public\/images\/government-houses\/k\.jpg/);
  assert.match(why({ governors: { Kano: { file: "k.jpg", ...good, source: "javascript:alert(1)" } } })[0], /https link/);
  assert.match(why({ attractions: [{ state: "Kano", name: "Not Listed Rock", file: "a.jpg", ...good }] })[0], /not on Kano's list/);
  assert.match(why({ universities: [{ state: "Nowhere", name: "X", file: "a.jpg", ...good }] })[0], /No state named/);
});

test("import: an approved photo is kept unless --replace; a governor photo of a PREVIOUS holder is replaced", () => {
  const m = { governors: { Lagos: { file: "l2.jpg", ...good } }, governmentHouses: { Lagos: { file: "l2.jpg", ...good } } };
  assert.deepEqual(planImport(m, states, places, ok).map((p) => p.action), ["skip", "skip"]);
  assert.deepEqual(planImport(m, states, places, { ...ok, replace: true }).map((p) => p.action), ["save", "save"]);
  const stale = [st("Lagos", { governorPhotoUrl: "/images/governors/lagos.jpg", governorPhotoStatus: "APPROVED", governorPhotoFor: "Previous Governor" })];
  assert.equal(planImport({ governors: { Lagos: { file: "l2.jpg", ...good } } }, stale, [], ok)[0].action, "save");
});

test("coverage: counts what is shown, waiting, missing and stale, for all four kinds", () => {
  const r = coverageReport([...states, st("Ogun", { governorPhotoUrl: "/i/o.jpg", governorPhotoStatus: "APPROVED", governorPhotoFor: "Old", governmentHousePhotoUrl: "https://x/o.jpg", governmentHousePhotoStatus: "PENDING" })], places);
  const [gov, house, attractions, unis] = r;
  assert.equal(gov.total, 5); assert.equal(gov.counts.APPROVED, 1); assert.equal(gov.counts.STALE, 1); assert.equal(gov.counts.NO_NAME, 1); assert.equal(gov.counts.NONE, 2);
  assert.deepEqual(gov.missing.sort(), ["Federal Capital Territory", "Kano", "Ogun", "Ondo"]);
  assert.equal(house.counts.APPROVED, 1); assert.equal(house.counts.PENDING, 1); assert.equal(house.counts.NONE, 3);
  assert.equal(attractions.total, 5); assert.equal(unis.total, 5); assert.ok(unis.missing.includes("Kano · Bayero University Kano"));
});

test("Government House: label, FCT wording and search queries", () => {
  assert.equal(houseLabel("Nasarawa", "Lafia"), "Government House, Lafia");
  assert.equal(houseLabel("Federal Capital Territory", "Abuja"), "FCT Administration headquarters, Abuja");
  assert.deepEqual(queriesFor("GOVERNMENT_HOUSE", "Government House", "Nasarawa", "Lafia"), ["Government House Lafia Nasarawa Nigeria", "Nasarawa State Government House", "Government House Lafia"]);
  assert.match(queriesFor("GOVERNMENT_HOUSE", "x", "Federal Capital Territory", "Abuja")[0], /Federal Capital Territory Administration/);
  assert.equal(houseSearchName("Federal Capital Territory"), "Federal Capital Territory Administration");
  assert.equal(houseSearchName("Kano"), "Government House");
  assert.deepEqual(governmentHouseContext({ name: "Akwa Ibom", capital: "Uyo" }), ["akwa", "ibom", "uyo"]);
  assert.ok(governmentHouseContext({ name: "Federal Capital Territory", capital: "Abuja" }).includes("fcta"));
});

test("Government House search: a Government House of another place is never proposed", () => {
  const c = (title: string, description: string): Candidate => ({ title, description, mime: "image/jpeg", width: 2000, height: 1200, license: "CC BY-SA 4.0", index: 0, artist: "A", pageUrl: "https://x", thumbUrl: "https://t" } as Candidate);
  const ctx = governmentHouseContext({ name: "Nasarawa", capital: "Lafia" });
  const pick = (cands: Candidate[]) => pickBest(cands, "Government House", { minMatch: 0.6, requireAny: ctx });
  assert.equal(pick([c("File:Government House Sydney.jpg", "Government House, Sydney, Australia")]), null);
  assert.equal(pick([c("File:Government House Lafia.jpg", "Government House in Lafia, Nasarawa State, Nigeria")])?.candidate.title, "File:Government House Lafia.jpg");
});

test("Government House photo is shown under the contact address only once approved", () => {
  const rec = { name: "Nasarawa", capital: "Lafia", geopoliticalZone: "NORTH_CENTRAL", dateCreated: "October 1, 1996", population: 1, landAreaKm2: 1, resources: [], places: [], touristAttractions: [], mainCrops: [], keySectors: [], notableInstitutions: [], contactAddress: "Lafia", governorName: null,
    governmentHousePhotoUrl: "/images/government-houses/nasarawa.jpg", governmentHousePhotoCredit: "A. Person", governmentHousePhotoLicense: "CC BY 4.0", governmentHousePhotoSourceUrl: "https://commons.wikimedia.org/wiki/File:N.jpg", governmentHousePhotoStatus: "PENDING" } as unknown as StateRecord;
  assert.equal(buildProfile(rec).contact.housePhoto, null);
  const shown = buildProfile({ ...rec, governmentHousePhotoStatus: "APPROVED" } as StateRecord).contact;
  assert.deepEqual(shown.housePhoto, { url: "/images/government-houses/nasarawa.jpg", alt: "Government House, Lafia", credit: "A. Person · CC BY 4.0", sourceUrl: "https://commons.wikimedia.org/wiki/File:N.jpg" });
  assert.equal(buildProfile({ ...rec, governmentHousePhotoStatus: "REJECTED" } as StateRecord).contact.housePhoto, null);
});
