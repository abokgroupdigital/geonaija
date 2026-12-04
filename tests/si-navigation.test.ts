import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HERO_CHIPS } from "@/lib/si/prompts";
import { getActivity } from "@/lib/si/activities";
import { DEFAULTS } from "@/lib/si/homepage-assets";
import { TRY_ASKING } from "../app/si/TrySuggestions";

const read = (p: string) => readFileSync(p, "utf8");

test("every SI suggestion chip has a real action: an AI question in a real activity, or the Trip environment", () => {
  assert.deepEqual(HERO_CHIPS.map((c) => c.label), ["Explore Lagos State", "Best Universities", "Oil & Gas in Nigeria", "Plan a Trip"]);
  for (const c of HERO_CHIPS) {
    assert.ok(getActivity(c.activity), `${c.label} → known activity`);
    if (c.prompt !== null) assert.ok(c.prompt.length > 20, `${c.label} sends a real question`);
  }
  const by = Object.fromEntries(HERO_CHIPS.map((c) => [c.label, c]));
  assert.equal(by["Plan a Trip"].activity, "trip"); assert.equal(by["Plan a Trip"].prompt, null, "opens the Trip environment (a trip needs details first)");
  assert.match(by["Explore Lagos State"].prompt!, /Lagos State/); assert.equal(by["Explore Lagos State"].activity, "explore");
  assert.match(by["Best Universities"].prompt!, /universities/i);
  assert.match(by["Oil & Gas in Nigeria"].prompt!, /oil and gas/i); assert.equal(by["Oil & Gas in Nigeria"].activity, "research");
});

test("chips are handled in-page, 'Try asking' cards send real questions, and every discovery card has a real destination", () => {
  const hero = read("app/si/Hero.tsx"), ws = read("app/si/SiWorkspace.tsx");
  assert.ok(!/href=["']\/["']/.test(hero), "Hero has no link to /");
  assert.match(hero, /onClick=\{\(\) => onChip\(s\)\}/);
  assert.match(ws, /function pick\(s: Suggestion\) \{ if \(s\.prompt\) void send\(s\.prompt, s\.activity\); else startActivity\(s\.activity\); \}/);
  assert.match(ws, /<TrySuggestions onPick=\{pick\} \/>/);
  assert.deepEqual(TRY_ASKING.map((t) => t.label), ["Teach me Nigerian History", "Explain quadratic equations", "Find universities in Nigeria", "Show me mineral resources in Nigeria", "Plan a 3-day trip to Obudu Mountain"]);
  for (const t of TRY_ASKING) { assert.ok(getActivity(t.activity), t.label); assert.ok(t.prompt && t.prompt.length > 20, t.label); }
  assert.equal(TRY_ASKING.at(-1)!.activity, "trip");
  // Discovery cards: each goes to an existing page, or asks GeoNaija SI in-page. Never to the bare homepage.
  for (const d of Object.values(DEFAULTS)) { assert.ok(d.href !== "/", "no card points at the bare homepage"); assert.ok(d.href !== null || (d.ask && d.ask.length > 20)); }
  assert.equal(DEFAULTS.ATLAS.href, "/#atlas");
  assert.match(read("app/components/geonaija/HeroSection.tsx"), /id="atlas"/, "the #atlas target exists on the homepage");
  assert.match(ws, /<DiscoveryCards cards=\{cards\} onAsk=\{\(prompt\) => void send\(prompt, "explore"\)\} \/>/);
});

test("the SI sidebar has no website links (Atlas/States/Resources/Compare/Games/News) and keeps its own sections", () => {
  const sb = read("app/si/Sidebar.tsx");
  for (const l of ["/states", "/resources", "/compare", "/games", "/news"]) assert.ok(!sb.includes(`"${l}"`), l);
  for (const t of ["New Conversation", "Recent Conversations", "Search conversations"]) assert.ok(sb.includes(t), t);
  assert.match(sb, /flex h-full min-h-0 flex-col/); assert.match(sb, /min-h-0 flex-1 space-y-0\.5 overflow-y-auto/);
});
