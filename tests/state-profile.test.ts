import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { LGA_COUNTS, senatorialDistrictsFor } from "../lib/state-facts";
import { buildProfile, formatCreated, placeCards, stateDisplayName, type StateRecord } from "../lib/state-profile";
import { PlaceCreateSchema, ResourceImageSchema, StateContentSchema } from "../lib/content";
import { STATE_PROFILES } from "../prisma/state-profiles";

const seedNames = [...fs.readFileSync("prisma/seed.ts", "utf8").matchAll(/id: "NG-[A-Z]{2}",\s+name: "([^"]+)"/g)].map((m) => m[1]);

test("all 36 states + FCT are in the seed and each has a constitutional LGA count (774 in total)", () => {
  assert.equal(seedNames.length, 37);
  for (const n of seedNames) assert.ok(LGA_COUNTS[n] > 0, `missing LGA count for ${n}`);
  assert.equal(Object.keys(LGA_COUNTS).length, 37);
  assert.equal(Object.values(LGA_COUNTS).reduce((a, b) => a + b, 0), 774);
  assert.equal(senatorialDistrictsFor("Kogi"), 3);
  assert.equal(senatorialDistrictsFor("Federal Capital Territory"), 1);
});

test("display names: 'State' is added once, never to the FCT", () => {
  assert.equal(stateDisplayName("Kogi"), "Kogi State");
  assert.equal(stateDisplayName("Kogi State"), "Kogi State");
  assert.equal(stateDisplayName("Federal Capital Territory"), "Federal Capital Territory");
  assert.equal(stateDisplayName("FCT"), "FCT");
});

test("creation dates are shown day-first; unknown formats are left alone", () => {
  assert.equal(formatCreated("August 27, 1991"), "27 August 1991");
  assert.equal(formatCreated("27 August 1991"), "27 August 1991");
  assert.equal(formatCreated("circa 1960s"), "circa 1960s");
});

const base: StateRecord = {
  name: "Kogi", capital: "Lokoja", geopoliticalZone: "NORTH_CENTRAL", dateCreated: "August 27, 1991", population: 3278487, landAreaKm2: 29833,
  slogan: "The Confluence State", lgaCount: 21, senatorialDistricts: 3, officialWebsite: "https://kogistate.gov.ng",
  governorName: "Ahmed Usman Ododo", governorTitle: "Alhaji", deputyGovernorName: "Salifu Joel Oyibo", governorParty: "APC", governorAssumedOffice: "2024-01-27T00:00:00.000Z", governorProfile: "bio",
  governorPhotoUrl: "https://example.org/g.jpg", governorPhotoCredit: "A", governorPhotoLicense: "CC BY 4.0", governorPhotoSourceUrl: null, governorPhotoStatus: "APPROVED", governorPhotoFor: "Ahmed Usman Ododo",
  history: "h", tourismOverview: null, touristAttractions: ["Mount Patti", "Idah Hills"], agricultureOverview: null, mainCrops: [], investmentOverview: null, keySectors: [], infrastructureOverview: null,
  notableInstitutions: ["Federal University, Lokoja"], contactAddress: null, contactPhone: null, contactEmail: null,
  imageUrl: null, imageCredit: null, imageLicense: null, imageSourceUrl: null, imageStatus: "NONE",
  resources: [{ id: 1, name: "Iron ore", type: "MINERAL", description: "d", locationWithinState: "Ajaokuta", imageUrl: null, imageCredit: null }],
  places: [
    { id: "p1", kind: "ATTRACTION", name: "Mount Patti", imageUrl: "https://example.org/p.jpg", imageCredit: "B", imageLicense: "CC0", imageSourceUrl: null, imageStatus: "APPROVED", isPublished: true },
    { id: "p2", kind: "ATTRACTION", name: "Idah Hills", imageUrl: "https://example.org/i.jpg", imageCredit: null, imageLicense: null, imageSourceUrl: null, imageStatus: "PENDING", isPublished: true },
    { id: "p3", kind: "INDUSTRY", name: "Ajaokuta Steel Company", imageUrl: "https://example.org/a.jpg", imageCredit: "C", imageLicense: "CC0", imageSourceUrl: null, imageStatus: "APPROVED", isPublished: true },
    { id: "p4", kind: "ATTRACTION", name: "Hidden Place", imageUrl: null, imageCredit: null, imageLicense: null, imageSourceUrl: null, imageStatus: "NONE", isPublished: false },
  ],
};

test("profile: hero, leader card, facts and photo rules", () => {
  const p = buildProfile(base);
  assert.equal(p.displayName, "Kogi State");
  assert.equal(p.hero, null); // no approved hero photo → graceful plain hero, never a made-up picture
  assert.equal(p.leader?.fullName, "Alhaji Ahmed Usman Ododo");
  assert.equal(p.leader?.honorific, "His Excellency");
  assert.equal(p.leader?.subtitle, "Executive Governor, Kogi State");
  assert.equal(p.leader?.deputy, "Salifu Joel Oyibo");
  assert.equal(p.leader?.photo?.credit, "A · CC BY 4.0");
  assert.equal(p.created, "27 August 1991");
  assert.deepEqual(p.facts.map((f) => f.label), ["Population", "Land area", "LGAs", "Senatorial districts"]);
});

test("a governor photo recorded for someone else is never shown as the current governor", () => {
  const p = buildProfile({ ...base, governorName: "New Person", governorPhotoFor: "Ahmed Usman Ododo" });
  assert.equal(p.leader?.photo, null);
});

test("pending / rejected photos are never shown; unpublished places are hidden; discover has only real photos", () => {
  const p = buildProfile(base);
  assert.equal(p.attractions.find((a) => a.name === "Idah Hills")?.photo, null);
  assert.ok(!p.attractions.some((a) => a.name === "Hidden Place"));
  assert.deepEqual(p.discover.map((d) => d.name), ["Mount Patti", "Ajaokuta Steel Company"]);
  assert.equal(p.industries.length, 1);
});

test("FCT uses 'Minister', never 'Governor' or 'Deputy Governor'", () => {
  const p = buildProfile({ ...base, name: "Federal Capital Territory", deputyGovernorName: "Someone" });
  assert.equal(p.displayName, "Federal Capital Territory");
  assert.equal(p.leader?.roleLabel, "Minister");
  assert.equal(p.leader?.deputy, null);
  assert.equal(p.facts.find((f) => f.value === "21")?.label, "Area Councils");
});

test("places: a state's cards come only from its own names and rows (no cross-state inheritance)", () => {
  const rows = base.places;
  const lagos = placeCards(["Lekki Conservation Centre"], [], ["ATTRACTION"], (n) => n);
  assert.deepEqual(lagos.map((c) => c.name), ["Lekki Conservation Centre"]);
  assert.equal(lagos[0].photo, null);
  assert.ok(placeCards(["Mount Patti"], rows, ["ATTRACTION"], (n) => n).every((c) => c.name !== "Ajaokuta Steel Company"));
});

test("resource photos need an address; alt text falls back to a descriptive default", () => {
  const p = buildProfile({ ...base, resources: [{ ...base.resources[0], imageUrl: "/images/iron.jpg", imageCredit: "D", imageLicense: "Own work" }] });
  assert.equal(p.resources[0].photo?.alt, "Iron ore in Kogi State");
  assert.equal(p.resources[0].photo?.credit, "D · Own work");
  assert.equal(buildProfile(base).resources[0].photo, null);
});

test("admin schemas: list fields, new place kinds, resource photo fields, unsafe values rejected", () => {
  const d = StateContentSchema.parse({ stateId: "NG-KO", airports: "A\n\n  B  \n", slogan: "The Confluence State", officialWebsite: "https://kogistate.gov.ng", lgaCount: "21", contactEmail: "" });
  assert.deepEqual(d.airports, ["A", "B"]); assert.deepEqual(d.majorRoads, []); assert.equal(d.lgaCount, 21); assert.equal(d.contactEmail, undefined);
  assert.throws(() => StateContentSchema.parse({ stateId: "x", officialWebsite: "http://insecure.example" }));
  assert.throws(() => StateContentSchema.parse({ stateId: "x", contactEmail: "not-an-email" }));
  assert.equal(PlaceCreateSchema.parse({ stateId: "x", kind: "FESTIVAL", name: "Ogani Festival" }).kind, "FESTIVAL");
  assert.throws(() => PlaceCreateSchema.parse({ stateId: "x", kind: "UNIVERSITY", name: "Some University" }));
  assert.equal(ResourceImageSchema.parse({ id: "4", imageUrl: "/images/iron.jpg" }).id, 4);
  assert.throws(() => ResourceImageSchema.parse({ id: "4", imageUrl: "javascript:alert(1)" }));
});

test("state profile content files: verified-only shape, unique names, https links, no photo addresses", () => {
  for (const p of STATE_PROFILES) {
    assert.ok(seedNames.includes(p.stateName), `${p.stateName} is not a seeded state`);
    const names = p.places.map((x) => `${x.kind}|${x.name}`);
    assert.equal(new Set(names).size, names.length, "duplicate place");
    for (const pl of p.places) if (pl.website) assert.match(pl.website, /^https:\/\//);
    if (p.officialWebsite) assert.match(p.officialWebsite, /^https:\/\//);
    assert.ok(!JSON.stringify(p).includes("imageUrl"), "photos must not be hard-coded");
    for (const r of p.renames ?? []) assert.ok(p.places.some((x) => x.kind === r.kind && x.name === r.to), "rename target must be a listed place");
  }
});
