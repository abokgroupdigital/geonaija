import { imageUrlAllowed } from "@/lib/images/commons";
import { photoMetaError } from "@/lib/content";

/**
 * Bulk registration of governor (and FCT Minister) portraits from a manifest file, for photos you took, were given, or found under a free licence.
 * This only PLANS: it checks every entry and says what would be saved. scripts/governor-photos.ts does the writing, with the same fields
 * `images:review -- set --kind governor` writes (APPROVED, tied to the current governor's name).
 */
export interface ManifestEntry { file?: string; url?: string; credit?: string; license?: string; source?: string }
export type Manifest = Record<string, ManifestEntry>;
export interface StateLite { id: string; name: string; governorName: string | null; governorPhotoUrl: string | null; governorPhotoStatus: string; governorPhotoFor: string | null }
export type PlanItem =
  | { state: string; action: "save"; url: string; credit: string; license: string; source: string | null; note?: string }
  | { state: string; action: "skip"; reason: string }
  | { state: string; action: "error"; reason: string };

export const LOCAL_DIR = "/images/governors/";

export function planGovernorImport(manifest: Manifest, states: StateLite[], opts: { replace?: boolean; fileExists: (publicPath: string) => boolean }): PlanItem[] {
  const byName = new Map(states.map((s) => [s.name.toLowerCase(), s]));
  const out: PlanItem[] = [];
  for (const [key, e] of Object.entries(manifest)) {
    const st = byName.get(key.trim().toLowerCase());
    if (!st) { out.push({ state: key, action: "error", reason: `No state named "${key}" (the FCT is "Federal Capital Territory").` }); continue; }
    if (!st.governorName) { out.push({ state: st.name, action: "error", reason: "No governor name on record." }); continue; }
    const url = e.url?.trim() || (e.file ? `${LOCAL_DIR}${e.file.trim().replace(/^\/+/, "")}` : "");
    if (!url) { out.push({ state: st.name, action: "error", reason: 'Give either "file" (a file in public/images/governors/) or "url" (https).' }); continue; }
    if (!imageUrlAllowed(url)) { out.push({ state: st.name, action: "error", reason: `Not an allowed image address: ${url} (use https://… or a .jpg/.png/.webp file in public/images/governors/).` }); continue; }
    const meta = photoMetaError(url, e.credit?.trim() || undefined, e.license?.trim() || undefined);
    if (meta) { out.push({ state: st.name, action: "error", reason: meta }); continue; }
    if (url.startsWith("/") && !opts.fileExists(url)) { out.push({ state: st.name, action: "error", reason: `File not found: public${url}` }); continue; }
    if (e.source && !/^https:\/\//i.test(e.source)) { out.push({ state: st.name, action: "error", reason: '"source" must be an https link to the photo\'s page.' }); continue; }
    const hasOwn = !!st.governorPhotoUrl && st.governorPhotoStatus === "APPROVED" && st.governorPhotoFor === st.governorName;
    if (hasOwn && !opts.replace) { out.push({ state: st.name, action: "skip", reason: "Already has an approved photo of the current governor (use --replace to overwrite)." }); continue; }
    out.push({ state: st.name, action: "save", url, credit: e.credit!.trim(), license: e.license!.trim(), source: e.source?.trim() || null, note: hasOwn ? "replaces the current photo" : undefined });
  }
  return out;
}

export type CoverageRow = { state: string; person: string | null; role: "Governor" | "Minister"; status: "APPROVED" | "PENDING" | "REJECTED" | "NONE" | "STALE" | "NO_NAME"; credit: string | null };

/** Per-profile photo coverage. STALE = the stored photo was approved for a previous holder of the office, so the page hides it. */
export function governorCoverage(states: (StateLite & { governorPhotoCredit: string | null })[]): CoverageRow[] {
  return states.map((s) => {
    const role: CoverageRow["role"] = /^federal capital territory$/i.test(s.name) ? "Minister" : "Governor";
    const stale = !!s.governorPhotoUrl && s.governorPhotoFor !== null && s.governorPhotoFor !== s.governorName;
    const status = !s.governorName ? "NO_NAME" : stale ? "STALE" : !s.governorPhotoUrl ? "NONE" : (s.governorPhotoStatus as CoverageRow["status"]);
    return { state: s.name, person: s.governorName, role, status, credit: s.governorPhotoCredit };
  }).sort((a, b) => a.state.localeCompare(b.state));
}
