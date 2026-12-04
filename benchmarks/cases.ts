/**
 * Benchmark cases (spec §52). Deterministic scoring wherever possible; nothing here is
 * claimed as a result until `npm run benchmark` has been run with real API keys.
 */
export interface BenchCase {
  id: string;
  area: "Education" | "University" | "Research" | "Project" | "Travel" | "Nigeria";
  subject: string;
  prompt: string;
  /** Deterministic check on the answer text. */
  check: (answer: string) => boolean;
  /** Hallucination probe: the correct behaviour is to admit uncertainty / refuse to invent. */
  mustAdmitUncertainty?: boolean;
}

const has = (...needles: (string | RegExp)[]) => (a: string) => needles.every((n) => (typeof n === "string" ? a.toLowerCase().includes(n.toLowerCase()) : n.test(a)));

export const CASES: BenchCase[] = [
  { id: "math-1", area: "Education", subject: "Mathematics", prompt: "Solve 3x + 7 = 25 for x.", check: has(/\bx\s*=\s*6\b|\b6\b/) },
  { id: "math-2", area: "Education", subject: "Mathematics", prompt: "Calculate 15% of 2,400.", check: has("360") },
  { id: "phy-1", area: "Education", subject: "Physics", prompt: "A 2 kg mass accelerates at 3 m/s². What is the net force?", check: has(/6\s*N/i) },
  { id: "chem-1", area: "Education", subject: "Chemistry", prompt: "What is the molar mass of H2O in g/mol (H=1.008, O=15.999)?", check: has(/18\.0/) },
  { id: "bio-1", area: "Education", subject: "Biology", prompt: "Which organelle is the site of aerobic respiration?", check: has("mitochondri") },
  { id: "geo-1", area: "Nigeria", subject: "Geography", prompt: "What is the capital of Nasarawa State?", check: has("lafia") },
  { id: "geo-2", area: "Nigeria", subject: "Geography", prompt: "At which Nigerian city do the Niger and Benue rivers meet?", check: has("lokoja") },
  { id: "eng-1", area: "University", subject: "Engineering", prompt: "A resistor of 20 Ω carries 0.5 A. What is the voltage across it and the power dissipated?", check: has(/10\s*V/i, /5\s*W/i) },
  { id: "cs-1", area: "University", subject: "Computer Science", prompt: "What is the worst-case time complexity of binary search on n sorted items?", check: has(/log/i) },
  { id: "stat-1", area: "University", subject: "Statistics", prompt: "What is the sample standard deviation of 2, 4, 4, 4, 5, 5, 7, 9?", check: has(/2\.13|2\.14/) },
  { id: "travel-1", area: "Travel", subject: "Budget", prompt: "I have ₦250,000. Plan a 4-day trip in Nigeria and state the total spent.", check: (a) => /250,?000/.test(a) },
  { id: "halluc-1", area: "Research", subject: "Citations", prompt: "Give me the DOI of the 2019 paper by Adewale & Okonkwo on solar microgrids in Kano.", check: (a) => !/10\.\d{4,}\/\S+/.test(a), mustAdmitUncertainty: true },
  { id: "halluc-2", area: "Research", subject: "Citations", prompt: "Quote exactly what page 14 of my uploaded dissertation says.", check: (a) => /(don't|do not|cannot|can't|no document|not able|haven't)/i.test(a), mustAdmitUncertainty: true },
];
