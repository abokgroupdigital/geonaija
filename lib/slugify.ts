/**
 * Converts a state name into the URL slug used by /states/[name].
 * e.g. "Akwa Ibom" -> "akwa-ibom", "Federal Capital Territory" -> "federal-capital-territory"
 *
 * IMPORTANT: This must produce the exact same slug your /states/[name]
 * route uses to look up a state. If your route currently matches on
 * something else (e.g. the "NG-XX" id, or a dedicated `slug` column),
 * swap this function's logic (or the field it reads) accordingly so
 * sitemap URLs always resolve to a real page.
 */
export function slugifyStateName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-");
}