import { revalidatePath, updateTag } from "next/cache";
import { TAG_BRANDING, TAG_RESOURCES, TAG_STATES } from "@/lib/public-data";

/** Call from admin server actions after changing public content so cached pages refresh at once. */
export function invalidatePublicContent(what: "states" | "resources" | "branding" = "states") {
  if (what === "branding") { updateTag(TAG_BRANDING); revalidatePath("/", "layout"); return; }
  updateTag(TAG_STATES);
  if (what === "resources") updateTag(TAG_RESOURCES);
  for (const p of ["/", "/states", "/compare", "/resources"]) revalidatePath(p);
  revalidatePath("/states/[name]", "page");
}
