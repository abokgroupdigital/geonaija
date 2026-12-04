import { cache } from "react";
import { getBrandingCached } from "@/lib/public-data";

/** Saved branding (Admin → Branding), or null when none is saved or the database is unavailable. Never throws.
 *  Cached across requests (tag "branding"), so the root layout no longer pays a database round trip on every page. */
export const getBranding = cache(getBrandingCached);
