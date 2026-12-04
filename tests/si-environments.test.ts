import { test } from "node:test";
import assert from "node:assert/strict";
import { ACTIVITIES, isActivityId } from "@/lib/si/activities";
import { ENVS, envForActivity } from "@/app/si/environments";
import { CREATE_TEMPLATES, HERO_CHIPS, explorePrompt, stateLabel, tripPrompt, withLevel } from "@/lib/si/prompts";
import { formatBytes, relativeTime } from "@/lib/si/relative-time";
import { parseBudgetNaira, parseDays, parseTravellers } from "@/lib/travel/parse";

test("the five environments sit on the nine existing activities (no activity is orphaned except the general 'ask')", () => {
  assert.deepEqual(ENVS.map((e) => e.id), ["learn", "research", "explore", "trip", "create"]);
  for (const a of ACTIVITIES) assert.equal(envForActivity(a.id)?.id === undefined, a.id === "ask", a.id);
  for (const e of ENVS) { assert.ok(e.activities.includes(e.defaultActivity)); assert.ok(e.activities.every(isActivityId)); assert.ok(e.modes.every((m) => e.activities.includes(m.activity))); }
});
test("trip planner prompt is parsed back into exactly the numbers the form held", () => {
  const p = tripPrompt({ state: "Taraba", days: 4, budget: 300000, travellers: 3 });
  assert.equal(p, "Plan a 4-day trip around Taraba State with a budget of ₦300,000 for 3 people.");
  assert.equal(parseDays(p), 4); assert.equal(parseBudgetNaira(p), 300_000); assert.equal(parseTravellers(p), 3);
  assert.equal(tripPrompt({ state: "Plateau", days: 99 }), "Plan a 14-day trip around Plateau State.");
  assert.equal(tripPrompt({ state: "FCT", days: 2, budget: 500 }), "Plan a 2-day trip around the Federal Capital Territory.");
  assert.equal(stateLabel("Federal Capital Territory"), "the Federal Capital Territory");
});
test("prompt helpers: level prefix, explore prompt, chips and templates all target real activities", () => {
  assert.equal(withLevel(null, "Explain X"), "Explain X"); assert.equal(withLevel("SSS", "Explain X"), "I am a SSS student. Explain X"); assert.match(withLevel("University", "Q"), /^I am a university student\./);
  assert.match(explorePrompt("Enugu"), /Enugu State/);
  assert.ok(HERO_CHIPS.every((c) => isActivityId(c.activity))); assert.deepEqual(HERO_CHIPS.map((c) => c.label), ["Explore Lagos State", "Best Universities", "Oil & Gas in Nigeria", "Plan a Trip"]);
  assert.equal(HERO_CHIPS.find((c) => c.label === "Plan a Trip")!.prompt, null, "a trip needs details, so the chip opens the planner");
  assert.ok(CREATE_TEMPLATES.every((t) => isActivityId(t.activity) && envForActivity(t.activity)?.id === "create"));
});
test("relative time labels", () => {
  const now = new Date(2026, 10, 28, 12, 0, 0).getTime();
  const ago = (ms: number) => relativeTime(new Date(now - ms), now);
  assert.equal(ago(10_000), "Just now"); assert.equal(ago(5 * 60_000), "5m ago"); assert.equal(ago(2 * 3_600_000), "2h ago");
  assert.equal(relativeTime(new Date(2026, 10, 27, 9, 0), now), "Yesterday"); assert.equal(relativeTime(new Date(2026, 10, 25, 9, 0), now), "3 days ago");
  assert.equal(relativeTime("not a date", now), ""); assert.equal(formatBytes(3.4 * 1024 * 1024), "3.4 MB");
});
