import type { AITask, AgentId } from "./types";

/**
 * The nine GeoNaija SI activities. Shared by the server (to route a conversation) and the client (to draw the sidebar),
 * so it must stay free of server-only imports.
 *
 * A conversation belongs to exactly one activity for its whole life. `defaultTask` is used when the message
 * classifier is unsure or disagrees with the activity; `allowed` lists the tasks that may legitimately override it
 * (e.g. a maths question asked inside Learn is better served by the STEM agent than the Tutor).
 */
export const ACTIVITY_IDS = ["learn", "exam", "research", "project", "presentation", "data", "explore", "trip", "ask"] as const;
export type ActivityId = (typeof ACTIVITY_IDS)[number];

export interface Activity {
  id: ActivityId;
  label: string;
  emoji: string;
  hint: string;
  /** Agent used when nothing more specific applies. `null` = let the classifier choose (Ask GeoNaija SI). */
  agent: AgentId | null;
  defaultTask: AITask | null;
  allowed: AITask[];
}

export const ACTIVITIES: Activity[] = [
  { id: "learn", label: "Learn", emoji: "🎓", hint: "Teach me how photosynthesis works", agent: "tutor", defaultTask: "TUTORING", allowed: ["TUTORING", "STEM_PROBLEM", "GEONAIJA_KNOWLEDGE"] },
  { id: "exam", label: "Study for an Exam", emoji: "📚", hint: "Help me prepare for JAMB Biology in 6 weeks", agent: "tutor", defaultTask: "EXAM_PREPARATION", allowed: ["EXAM_PREPARATION", "STEM_PROBLEM", "TUTORING"] },
  { id: "research", label: "Research", emoji: "🔬", hint: "Explain Nigeria's major mineral resources and where they are found", agent: "research", defaultTask: "RESEARCH", allowed: ["RESEARCH", "DOCUMENT_ANALYSIS", "GEONAIJA_KNOWLEDGE"] },
  { id: "project", label: "Work on a Project", emoji: "📝", hint: "Help me plan my final-year project on solar power", agent: "project", defaultTask: "PROJECT_DESIGN", allowed: ["PROJECT_DESIGN", "DOCUMENT_ANALYSIS", "RESEARCH"] },
  { id: "presentation", label: "Prepare a Presentation", emoji: "🎤", hint: "Act as my examiner and ask me about my methodology", agent: "coach", defaultTask: "PRESENTATION", allowed: ["PRESENTATION"] },
  { id: "data", label: "Analyze Data", emoji: "📊", hint: "How do I compare two groups' mean scores?", agent: "stem", defaultTask: "DATA_ANALYSIS", allowed: ["DATA_ANALYSIS", "STEM_PROBLEM"] },
  { id: "explore", label: "Explore Nigeria", emoji: "🌍", hint: "Tell me about Kaduna State", agent: "knowledge", defaultTask: "GEONAIJA_KNOWLEDGE", allowed: ["GEONAIJA_KNOWLEDGE", "TRAVEL"] },
  { id: "trip", label: "Plan a Trip", emoji: "✈️", hint: "Plan a 4-day trip around Taraba State with ₦300,000", agent: "travel", defaultTask: "TRAVEL", allowed: ["TRAVEL"] },
  { id: "ask", label: "Ask GeoNaija SI", emoji: "🤖", hint: "Ask anything", agent: null, defaultTask: null, allowed: [] },
];

const BY_ID = new Map(ACTIVITIES.map((a) => [a.id, a]));

export function isActivityId(v: unknown): v is ActivityId {
  return typeof v === "string" && (ACTIVITY_IDS as readonly string[]).includes(v);
}

export function getActivity(id: ActivityId): Activity {
  return BY_ID.get(id)!;
}
