import { test } from "node:test";
import assert from "node:assert/strict";
import { roleChangeError } from "../lib/access";
import { governorIssues, newsIssues, placeIssues } from "../lib/verification";
import { InstitutionSchema, inSection } from "../lib/content";

const base = { actorId: "a", targetId: "b", targetRole: "STUDENT", newRole: "TEACHER", adminCount: 2 } as const;

test("role change: allowed, no-op, self-demotion, last admin", () => {
  assert.equal(roleChangeError(base), null);
  assert.equal(roleChangeError({ ...base, newRole: "ADMIN" }), null);
  assert.ok(roleChangeError({ ...base, newRole: "STUDENT" }));
  assert.ok(roleChangeError({ ...base, actorId: "b", targetRole: "ADMIN", newRole: "STUDENT" }));
  assert.ok(roleChangeError({ ...base, targetRole: "ADMIN", newRole: "STUDENT", adminCount: 1 }));
  assert.equal(roleChangeError({ ...base, targetRole: "ADMIN", newRole: "STUDENT", adminCount: 2 }), null);
  assert.ok(roleChangeError({ ...base, newRole: "ROOT" as never }));
});

test("verification: places", () => {
  const p = { name: "x", imageUrl: "/images/a.jpg", imageCredit: null, imageLicense: "Own", imageStatus: "APPROVED", description: "d", isPublished: true };
  assert.deepEqual(placeIssues(p), ["Shown photo has no credit or licence"]);
  assert.deepEqual(placeIssues({ ...p, imageCredit: "Me" }), []);
  assert.deepEqual(placeIssues({ ...p, imageStatus: "PENDING", description: null }), ["No description"]);
  assert.deepEqual(placeIssues({ ...p, isPublished: false, description: null }), []);
});

test("verification: governor portrait must match the current governor", () => {
  const g = { governorName: "A B", governorPhotoUrl: "/i.jpg", governorPhotoStatus: "APPROVED", governorPhotoFor: "a b", governorPhotoLicense: "Own", governorPhotoCredit: "Me" };
  assert.deepEqual(governorIssues(g), []);
  assert.equal(governorIssues({ ...g, governorName: "C D" }).length, 1);
  assert.equal(governorIssues({ ...g, governorName: null }).length, 1);
  assert.equal(governorIssues({ ...g, governorPhotoLicense: null }).length, 1);
  assert.deepEqual(governorIssues({ ...g, governorPhotoStatus: "NONE", governorName: "C D" }), []);
});

test("verification: news", () => {
  const n = { isPublished: true, source: null, sourceUrl: null, summary: null, imageUrl: "/i.jpg", imageCredit: null };
  assert.equal(newsIssues(n).length, 3);
  assert.deepEqual(newsIssues({ ...n, isPublished: false }), []);
  assert.deepEqual(newsIssues({ ...n, source: "Punch", summary: "s", imageCredit: "c" }), []);
});

test("institutions: sections and validation", () => {
  assert.equal(inSection("School", "schools"), true);
  assert.equal(inSection("University", "schools"), false);
  assert.equal(inSection(null, "universities"), true);
  assert.equal(inSection("School", "universities"), false);
  assert.doesNotThrow(() => InstitutionSchema.parse({ stateId: "KN", name: "Bayero University", institutionType: "University", established: "1962", website: "https://buk.edu.ng" }));
  assert.throws(() => InstitutionSchema.parse({ stateId: "KN", name: "X", institutionType: "University" }));
  assert.throws(() => InstitutionSchema.parse({ stateId: "KN", name: "Some School", institutionType: "Academy" }));
  assert.throws(() => InstitutionSchema.parse({ stateId: "", name: "Some School", institutionType: "School" }));
});
