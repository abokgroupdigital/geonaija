import { Compass, GraduationCap, Microscope, PenTool, Plane, type LucideIcon } from "lucide-react";
import type { ActivityId } from "@/lib/si/activities";

/**
 * The five SI environments are a presentation layer over the nine existing activities (the backend, the stored
 * conversations and the tests all keep using the nine). Each environment owns one or more activities.
 */
export const ENV_IDS = ["learn", "research", "explore", "trip", "create"] as const;
export type EnvId = (typeof ENV_IDS)[number];

export interface Env {
  id: EnvId;
  label: string;
  /** Sidebar line. */
  tagline: string;
  /** Right-panel line. */
  blurb: string;
  icon: LucideIcon;
  defaultActivity: ActivityId;
  activities: ActivityId[];
  /** Sub-modes shown as a toggle inside the environment (each is an existing activity). */
  modes: { activity: ActivityId; label: string }[];
}

export const ENVS: Env[] = [
  { id: "learn", label: "Learn", tagline: "Get smarter every day", blurb: "Explainers, summaries and tutor", icon: GraduationCap, defaultActivity: "learn", activities: ["learn", "exam"], modes: [{ activity: "learn", label: "Understand a topic" }, { activity: "exam", label: "Exam preparation" }] },
  { id: "research", label: "Research", tagline: "Deep knowledge & data", blurb: "Deep research and documents", icon: Microscope, defaultActivity: "research", activities: ["research", "data"], modes: [{ activity: "research", label: "Research a question" }, { activity: "data", label: "Analyze data" }] },
  { id: "explore", label: "Explore", tagline: "Places, people & resources", blurb: "States, LGAs, people and data", icon: Compass, defaultActivity: "explore", activities: ["explore"], modes: [] },
  { id: "trip", label: "Trip", tagline: "Plan your perfect journey", blurb: "Travel planning and guides", icon: Plane, defaultActivity: "trip", activities: ["trip"], modes: [] },
  { id: "create", label: "Create", tagline: "Generate content & ideas", blurb: "Write, outline and present", icon: PenTool, defaultActivity: "project", activities: ["project", "presentation"], modes: [{ activity: "project", label: "Project & reports" }, { activity: "presentation", label: "Presentations" }] },
];

export const envForActivity = (a: ActivityId): Env | null => ENVS.find((e) => e.activities.includes(a)) ?? null;
export const getEnv = (id: EnvId): Env => ENVS.find((e) => e.id === id)!;
