export interface LifeState {
  name: string;
  /** Core columns — present for every state, so the game still works when optional lists are empty. */
  capital?: string;
  geopoliticalZone?: string;
  mainCrops: string[];
  keySectors: string[];
  touristAttractions: string[];
  resources: { name: string }[];
}

export interface LifeScenario {
  id: string;
  persona: string; // e.g. "Farmer"
  emoji: string;
  prompt: string;
  options: string[]; // 4 state names
  answer: string;
  explanation: string;
}

type Rng = () => number;

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const norm = (s: string) => s.trim().toLowerCase();
const has = (list: string[], x: string) => list.some((v) => norm(v) === norm(x));

const ZONE_LABEL: Record<string, string> = {
  NORTH_CENTRAL: "North Central", NORTH_EAST: "North East", NORTH_WEST: "North West",
  SOUTH_EAST: "South East", SOUTH_SOUTH: "South South", SOUTH_WEST: "South West",
};

interface Kind {
  persona: string;
  emoji: string;
  /** Most states that may share a value (default 6). */
  maxHolders?: number;
  /** All distinct values of this kind across states, with the states that have each. */
  values: (s: LifeState) => string[];
  prompt: (v: string) => string;
  explain: (state: string, v: string) => string;
}

const KINDS: Kind[] = [
  { persona: "Farmer", emoji: "🌾", values: (s) => s.mainCrops, prompt: (v) => `You want to start a farm growing ${v}. Which state is a main ${v}-growing state?`, explain: (st, v) => `${st} lists ${v} among its main crops.` },
  { persona: "Entrepreneur", emoji: "💼", values: (s) => s.keySectors, prompt: (v) => `You are launching a business in the ${v} sector. Which state lists it as a key sector?`, explain: (st, v) => `${st} lists "${v}" as a key sector.` },
  { persona: "Geologist", emoji: "⛏️", values: (s) => s.resources.map((r) => r.name), prompt: (v) => `Your company explores for ${v}. Which state has ${v} among its natural resources?`, explain: (st, v) => `${st} has ${v} recorded among its natural resources.` },
  { persona: "Civil servant", emoji: "🏛️", values: (s) => (s.capital ? [s.capital] : []), prompt: (v) => `You have been posted to ${v}. Which state is it the capital of?`, explain: (st, v) => `${v} is the capital of ${st}.` },
  { persona: "Teacher", emoji: "🎒", maxHolders: 10, values: (s) => (s.geopoliticalZone ? [ZONE_LABEL[s.geopoliticalZone] ?? s.geopoliticalZone] : []), prompt: (v) => `You are moving to teach in the ${v} zone. Which of these states is in it?`, explain: (st, v) => `${st} is in the ${v} geopolitical zone.` },
  { persona: "Traveller", emoji: "🧭", values: (s) => s.touristAttractions, prompt: (v) => `You're moving to be near ${v}. Which state is it in?`, explain: (st, v) => `${v} is listed under ${st}'s tourist attractions.` },
];

/**
 * Builds scenarios from real state data. Every scenario has exactly one correct option:
 * distractors are only states that do NOT have the value, so answers can't be ambiguous.
 * Values that appear in more than `maxHolders` states are skipped (too easy to be fair).
 */
export function buildLifeScenarios(states: LifeState[], count = 10, rng: Rng = Math.random, maxHolders = 6): LifeScenario[] {
  if (states.length < 4) return [];
  const candidates: { kind: Kind; value: string; holders: LifeState[] }[] = [];
  for (const kind of KINDS) {
    const seen = new Map<string, string>();
    for (const s of states) for (const v of kind.values(s)) if (v.trim() && !seen.has(norm(v))) seen.set(norm(v), v.trim());
    for (const value of seen.values()) {
      const holders = states.filter((s) => has(kind.values(s), value));
      if (holders.length >= 1 && holders.length <= (kind.maxHolders ?? maxHolders) && states.length - holders.length >= 3) candidates.push({ kind, value, holders });
    }
  }
  const picked: LifeScenario[] = [];
  const usedPersona = new Map<string, number>();
  for (const c of shuffle(candidates, rng)) {
    if (picked.length >= count) break;
    // keep the mix varied: at most ceil(count/2) of any persona
    if ((usedPersona.get(c.kind.persona) ?? 0) >= Math.ceil(count / 2)) continue;
    const winner = c.holders[Math.floor(rng() * c.holders.length)];
    const others = states.filter((s) => !has(c.kind.values(s), c.value));
    const wrong = shuffle(others, rng).slice(0, 3);
    if (wrong.length < 3) continue;
    picked.push({
      id: `${c.kind.persona}-${norm(c.value)}`,
      persona: c.kind.persona,
      emoji: c.kind.emoji,
      prompt: c.kind.prompt(c.value),
      options: shuffle([winner, ...wrong], rng).map((s) => s.name),
      answer: winner.name,
      explanation: c.kind.explain(winner.name, c.value) + (c.holders.length > 1 ? ` (Also: ${c.holders.filter((h) => h !== winner).map((h) => h.name).join(", ")}.)` : ""),
    });
    usedPersona.set(c.kind.persona, (usedPersona.get(c.kind.persona) ?? 0) + 1);
  }
  return picked;
}

export function lifeTitle(correct: number, total: number): string {
  const p = total ? correct / total : 0;
  if (p >= 0.9) return "National Planner";
  if (p >= 0.7) return "Seasoned Settler";
  if (p >= 0.5) return "Rising Entrepreneur";
  return "Fresh Arrival";
}
