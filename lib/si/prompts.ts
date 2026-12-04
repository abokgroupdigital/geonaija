/**
 * Prompt builders for the SI environments (planner form, state picker, level selector, suggestion chips).
 * They only phrase a request; the numbers in a trip request are parsed back out by lib/travel/parse.ts and the budget
 * table is computed by code, exactly as for a typed request.
 */
import type { ActivityId } from "./activities";

export const stateLabel = (name: string) => (/^(fct|federal capital)/i.test(name) ? "the Federal Capital Territory" : `${name} State`);

const withCommas = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

export function tripPrompt(o: { state: string; days: number; budget?: number | null; travellers?: number | null }): string {
  const days = Math.min(14, Math.max(1, Math.round(o.days) || 1));
  let s = `Plan a ${days}-day trip around ${stateLabel(o.state)}`;
  if (o.budget && o.budget >= 1_000) s += ` with a budget of ₦${withCommas(o.budget)}`;
  if (o.travellers && o.travellers > 1) s += ` for ${Math.min(20, Math.round(o.travellers))} people`;
  return `${s}.`;
}

export const explorePrompt = (state: string) => `Tell me about ${stateLabel(state)}: its geography, natural resources, major institutions and tourist attractions.`;

export const LEVELS = ["JSS", "SSS", "University"] as const;
export type Level = (typeof LEVELS)[number];
export const withLevel = (level: Level | null, text: string) => (level ? `I am a ${level === "University" ? "university" : level} student. ${text}` : text);

export interface Suggestion { label: string; prompt: string | null; activity: ActivityId }

/** Hero chips on the general screen. `prompt: null` opens the environment instead of sending (a trip needs details first). */
export const HERO_CHIPS: Suggestion[] = [
  { label: "Explore Lagos State", activity: "explore", prompt: explorePrompt("Lagos") },
  { label: "Best Universities", activity: "explore", prompt: "Which are the leading universities in Nigeria? Group them by type (federal, state, private) and region, and say how you are judging \"best\"." },
  { label: "Oil & Gas in Nigeria", activity: "research", prompt: "Explain Nigeria's oil and gas resources: where they are found, how they are produced and why they matter economically." },
  { label: "Plan a Trip", activity: "trip", prompt: null },
];

export const LEARN_PROMPTS = ["Explain photosynthesis step by step", "Explain the area of a circle and what every variable means", "Summarise the causes of the Nigerian Civil War", "Teach me how to solve quadratic equations"];
export const EXAM_PROMPTS = ["Help me prepare for JAMB Biology in 6 weeks", "Give me 5 practice questions on Nigerian geography with answers explained"];
export const RESEARCH_PROMPTS = ["Explain Nigeria's major mineral resources, their locations and economic importance", "Compare agriculture in the Middle Belt and the South-West", "What factors drive urban growth in Nigerian cities?"];
export const DATA_PROMPTS = ["How do I compare the mean scores of two groups?", "Which chart suits population by state, and why?"];
export const EXPLORE_TOPICS: { label: string; prompt: (s: string) => string }[] = [
  { label: "Natural resources", prompt: (s) => `What natural resources is ${stateLabel(s)} known for, and where are they found?` },
  { label: "Universities & institutions", prompt: (s) => `What are the main universities and institutions in ${stateLabel(s)}?` },
  { label: "Tourist attractions", prompt: (s) => `What are the main tourist attractions in ${stateLabel(s)}?` },
  { label: "Geography & LGAs", prompt: (s) => `Describe the geography of ${stateLabel(s)} and its local government areas.` },
];
export const CREATE_TEMPLATES: { title: string; text: string; activity: ActivityId; prompt: string }[] = [
  { title: "Project proposal", text: "Problem, objectives, method and timeline", activity: "project", prompt: "Help me write a project proposal. Ask me for my topic and level, then outline the problem statement, objectives, methodology and a timeline." },
  { title: "Report structure", text: "A clear outline for a long report", activity: "project", prompt: "Help me structure a research report: give me an outline with headings and what to write under each, after asking about my topic." },
  { title: "Presentation outline", text: "Slides and speaking notes", activity: "presentation", prompt: "Help me prepare a presentation. Ask for my topic and audience, then draft a slide-by-slide outline with speaking notes." },
  { title: "Rehearse my defence", text: "Practice questions from an examiner", activity: "presentation", prompt: "Act as my examiner. Ask me one question at a time about my project and tell me how to improve each answer." },
];
