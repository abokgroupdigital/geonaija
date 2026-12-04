export interface QuizQuestion {
  id: string;
  category: string;
  stateName: string;
  question: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
}

export interface QuizState {
  id: string;
  name: string;
  capital: string;
  geopoliticalZone: string;
  dateCreated: string;
  governorName: string | null;
  resources: { name: string }[];
}

type Rng = () => number;

const ZONES: Record<string, string> = {
  NORTH_CENTRAL: "North Central", NORTH_EAST: "North East", NORTH_WEST: "North West",
  SOUTH_EAST: "South East", SOUTH_SOUTH: "South South", SOUTH_WEST: "South West",
};

function shuffle<T>(arr: T[], rng: Rng): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const key = (s: string) => s.trim().toLowerCase();

/** Distractors: distinct, never equal to the correct answer or to anything in `forbidden`. */
function wrongOptions(correct: string, pool: string[], forbidden: string[], rng: Rng, n = 3): string[] {
  const bad = new Set([correct, ...forbidden].map(key));
  const seen = new Set<string>();
  const unique = pool.filter((p) => {
    const k = key(p);
    if (!p.trim() || bad.has(k) || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
  return shuffle(unique, rng).slice(0, n);
}

/** "Lagos State" but "Federal Capital Territory" (never "…Territory State"). */
export function stateLabel(name: string): string {
  return /territory|fct/i.test(name) ? name : `${name} State`;
}

/** Pure quiz builder: every question has 4 distinct options with exactly one correct answer. */
export function buildQuizQuestions(states: QuizState[], count = 10, rng: Rng = Math.random): QuizQuestion[] {
  if (states.length < 4) return [];
  const capitals = states.map((s) => s.capital);
  const governors = states.map((s) => s.governorName).filter((g): g is string => !!g);
  const resources = states.flatMap((s) => s.resources.map((r) => r.name));
  const dates = states.map((s) => s.dateCreated);
  const zones = Object.values(ZONES);

  const mk = (s: QuizState, kind: string, category: string, question: string, correct: string, pool: string[], explanation: string, forbidden: string[] = []): QuizQuestion | null => {
    const wrong = wrongOptions(correct, pool, forbidden, rng);
    if (wrong.length < 3) return null;
    return { id: `${s.id}-${kind}`, category, stateName: s.name, question, correctAnswer: correct, options: shuffle([correct, ...wrong], rng), explanation };
  };

  const pool: QuizQuestion[] = [];
  for (const s of states) {
    const label = stateLabel(s.name);
    const zone = ZONES[s.geopoliticalZone];
    const qs = [
      mk(s, "capital", "Capitals", `What is the capital of ${label}?`, s.capital, capitals, `${s.capital} is the capital of ${label}.`),
      s.governorName ? mk(s, "governor", "Government", `Who is the Governor of ${label}?`, s.governorName, governors, `${s.governorName} is the Governor of ${label}.`) : null,
      zone ? mk(s, "zone", "Geography", `Which geopolitical zone is ${label} in?`, zone, zones, `${label} is in the ${zone} geopolitical zone.`) : null,
      // Distractors must not be ANY resource this state has — otherwise two answers could be right.
      s.resources.length ? mk(s, "resource", "Natural Resources", `Which of these natural resources is found in ${label}?`, s.resources[0].name, resources, `${s.resources[0].name} is one of ${label}'s natural resources.`, s.resources.map((r) => r.name)) : null,
      mk(s, "created", "History", `When was ${label} created?`, s.dateCreated, dates, `${label} was created on ${s.dateCreated}.`),
    ];
    for (const q of qs) if (q) pool.push(q);
  }
  return shuffle(pool, rng).slice(0, count);
}
