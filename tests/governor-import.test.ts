import { test } from "node:test";
import assert from "node:assert/strict";
import { governorCoverage, planGovernorImport, type StateLite } from "../lib/images/governor-import";

const st = (name: string, gov: string | null, over: Partial<StateLite> = {}): StateLite => ({ id: name, name, governorName: gov, governorPhotoUrl: null, governorPhotoStatus: "NONE", governorPhotoFor: null, ...over });
const states = [st("Kano", "Abba Kabir Yusuf"), st("Federal Capital Territory", "Nyesom Wike"), st("Lagos", "Babajide Sanwo-Olu", { governorPhotoUrl: "/images/governors/lagos.jpg", governorPhotoStatus: "APPROVED", governorPhotoFor: "Babajide Sanwo-Olu" }), st("Ondo", null)];
const ok = { fileExists: () => true };

test("import plan: a complete entry is saved for a state and for the FCT Minister", () => {
  const plan = planGovernorImport({ Kano: { file: "kano.jpg", credit: "A. Photographer", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:K.jpg" }, "federal capital territory": { file: "fct.jpg", credit: "Own", license: "Own work" } }, states, ok);
  assert.deepEqual(plan.map((p) => [p.state, p.action]), [["Kano", "save"], ["Federal Capital Territory", "save"]]);
  assert.equal((plan[0] as { url: string }).url, "/images/governors/kano.jpg");
});

test("import plan: nothing is saved without a credit and a licence, a real state, a governor name, a safe address and an existing file", () => {
  const reasons = (m: Parameters<typeof planGovernorImport>[0], fileExists = true) => planGovernorImport(m, states, { fileExists: () => fileExists }).map((p) => (p.action === "save" ? "save" : p.action + ": " + (p as { reason: string }).reason));
  assert.match(reasons({ Kano: { file: "k.jpg", credit: "x" } })[0], /^error: A photo needs a credit and a licence/);
  assert.match(reasons({ Atlantis: { file: "k.jpg", credit: "x", license: "y" } })[0], /No state named/);
  assert.match(reasons({ Ondo: { file: "k.jpg", credit: "x", license: "y" } })[0], /No governor name/);
  assert.match(reasons({ Kano: { url: "http://insecure.example/k.jpg", credit: "x", license: "y" } })[0], /Not an allowed image address/);
  assert.match(reasons({ Kano: { file: "../secret.jpg", credit: "x", license: "y" } })[0], /Not an allowed image address/);
  assert.match(reasons({ Kano: { file: "k.jpg", credit: "x", license: "y" } }, false)[0], /File not found/);
  assert.match(reasons({ Kano: { credit: "x", license: "y" } })[0], /either "file"/);
  assert.match(reasons({ Kano: { file: "k.jpg", credit: "x", license: "y", source: "javascript:alert(1)" } })[0], /https link/);
});

test("import plan: an existing approved photo of the current governor is kept unless --replace", () => {
  const m = { Lagos: { file: "lagos2.jpg", credit: "x", license: "y" } };
  assert.equal(planGovernorImport(m, states, ok)[0].action, "skip");
  assert.equal(planGovernorImport(m, states, { ...ok, replace: true })[0].action, "save");
});

test("coverage: shown / pending / none / stale (a previous governor's photo) / no name; the FCT is a Minister", () => {
  const rows = governorCoverage([
    { ...st("Kano", "Abba Kabir Yusuf", { governorPhotoUrl: "/i/k.jpg", governorPhotoStatus: "APPROVED", governorPhotoFor: "Abba Kabir Yusuf" }), governorPhotoCredit: "C" },
    { ...st("Federal Capital Territory", "Nyesom Wike", { governorPhotoUrl: "https://x/w.jpg", governorPhotoStatus: "PENDING", governorPhotoFor: "Nyesom Wike" }), governorPhotoCredit: null },
    { ...st("Lagos", "New Person", { governorPhotoUrl: "/i/l.jpg", governorPhotoStatus: "APPROVED", governorPhotoFor: "Old Person" }), governorPhotoCredit: null },
    { ...st("Ogun", "Dapo Abiodun"), governorPhotoCredit: null }, { ...st("Ondo", null), governorPhotoCredit: null },
  ]);
  const by = Object.fromEntries(rows.map((r) => [r.state, r]));
  assert.deepEqual([by.Kano.status, by["Federal Capital Territory"].status, by.Lagos.status, by.Ogun.status, by.Ondo.status], ["APPROVED", "PENDING", "STALE", "NONE", "NO_NAME"]);
  assert.equal(by["Federal Capital Territory"].role, "Minister");
  assert.equal(by.Kano.role, "Governor");
});
