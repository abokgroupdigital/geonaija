import { BarChart3, BookOpenCheck, FolderKanban, GraduationCap, MapPin, Microscope, Plane, Presentation, Sparkles, type LucideIcon } from "lucide-react";
import type { ActivityId } from "@/lib/si/activities";

/** Line icons for the nine activities (the emoji in lib/si/activities.ts stay for non-visual uses). */
export const ACTIVITY_ICON: Record<ActivityId, LucideIcon> = {
  learn: GraduationCap,
  exam: BookOpenCheck,
  research: Microscope,
  project: FolderKanban,
  presentation: Presentation,
  data: BarChart3,
  explore: MapPin,
  trip: Plane,
  ask: Sparkles,
};
