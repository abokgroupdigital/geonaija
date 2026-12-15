import { imageUrlAllowed } from "@/lib/images/commons";
import { photoMetaError } from "@/lib/content";

/**
 * One importer for photos you supply (your own, or free-licence ones you found): governors, Government Houses, attractions and universities.
 * This file only PLANS: it validates every entry and says what would be saved. scripts/image-tools.ts does the writing, with exactly the
 * fields `images:review -- set` writes (APPROVED, with credit and licence, tied to the person currently in office for governors).
 * Nothing is ever saved without a credit and a licence, an allowed address, and (for local files) a file that exists.
 */
export interface ManifestEntry { file?: string; url?: string; credit?: string; license?: string; source?: string }
export interface PlaceEntry extends ManifestEntry { state: string; name: string }
export interface Manifest { governors?: Record<string, ManifestEntry>; governmentHouses?: Record<string, ManifestEntry>; attractions?: PlaceEntry[]; universities?: PlaceEntry[] }

export interface StateLite {
  id: string; name: string; governorName: string | null; governorPhotoUrl: string | null; governorPhotoStatus: string; governorPhotoFor: string | null; governorPhotoCredit?: string | null;
  governmentHousePhotoUrl: string | null; governmentHousePhotoStatus: string;
  touristAttractions: string[]; notableInstitutions: string[];
}
export interface PlaceLite { stateId: string; kind: string; name: string; imageUrl: string | null; imageStatus: string }

export type PlanItem =
  | { section: string; target: string; action: "save"; url: string; credit: string; license: string; source: string | null; note?: string }
  | { section: string; target: string; action: "skip"; reason: string }
  | { section: string; target: string; action: "error"; reason: string };

export const FOLDERS = { governors: "/images/governors/", governmentHouses: "/images/government-houses/", attractions: "/images/places/", universities: "/images/places/" } as const;
export type Section = keyof typeof FOLDERS;

type Checked = { url: string; credit: string; license: string; source: string | null } | { error: string };

function check(section: Section, e: ManifestEntry, fileExists: (publicPath: string) => boolean): Checked {
  const url = e.url?.trim() || (e.file ? `${FOLDERS[section]}${e.file.trim().replace(/^\/+/, "")}` : "");
  if (!url) return { error: 'Give either "file" (a file in public' + FOLDERS[section] + ') or "url" (https).' };
  if (!imageUrlAllowed(url)) return { error: `Not an allowed image address: ${url} (use https://… or a .jpg/.png/.webp file in public${FOLDERS[section]}).` };
  const meta = photoMetaError(url, e.credit?.trim() || undefined, e.license?.trim() || undefined);
  if (meta) return { error: meta };
  if (url.startsWith("/") && !fileExists(url)) return { error: `File not found: public${url}` };
  if (e.source && !/^https:\/\//i.test(e.source)) return { error: '"source" must be an https link to the photo\'s page.' };
  return { url, credit: e.credit!.trim(), license: e.license!.trim(), source: e.source?.trim() || null };
}

export function planImport(manifest: Manifest, states: StateLite[], places: PlaceLite[], opts: { replace?: boolean; fileExists: (publicPath: string) => boolean }): PlanItem[] {
  const byName = new Map(states.map((s) => [s.name.toLowerCase(), s]));
  const out: PlanItem[] = [];
  const unknown = (section: string, target: string): PlanItem => ({ section, target, action: "error", reason: `No state named "${target}" (the FCT is "Federal Capital Territory").` });

  for (const [key, e] of Object.entries(manifest.governors ?? {})) {
    const st = byName.get(key.trim().toLowerCase());
    if (!st) { out.push(unknown("governors", key)); continue; }
    if (!st.governorName) { out.push({ section: "governors", target: st.name, action: "error", reason: "No governor name on record." }); continue; }
    const c = check("governors", e, opts.fileExists);
    if ("error" in c) { out.push({ section: "governors", target: st.name, action: "error", reason: c.error }); continue; }
    const own = !!st.governorPhotoUrl && st.governorPhotoStatus === "APPROVED" && st.governorPhotoFor === st.governorName;
    if (own && !opts.replace) { out.push({ section: "governors", target: st.name, action: "skip", reason: "Already has an approved photo of the current governor (use --replace to overwrite)." }); continue; }
    out.push({ section: "governors", target: st.name, action: "save", ...c, note: own ? "replaces the current photo" : undefined });
  }

  for (const [key, e] of Object.entries(manifest.governmentHouses ?? {})) {
    const st = byName.get(key.trim().toLowerCase());
    if (!st) { out.push(unknown("governmentHouses", key)); continue; }
    const c = check("governmentHouses", e, opts.fileExists);
    if ("error" in c) { out.push({ section: "governmentHouses", target: st.name, action: "error", reason: c.error }); continue; }
    const own = !!st.governmentHousePhotoUrl && st.governmentHousePhotoStatus === "APPROVED";
    if (own && !opts.replace) { out.push({ section: "governmentHouses", target: st.name, action: "skip", reason: "Already has an approved photo (use --replace to overwrite)." }); continue; }
    out.push({ section: "governmentHouses", target: st.name, action: "save", ...c, note: own ? "replaces the current photo" : undefined });
  }

  for (const section of ["attractions", "universities"] as const) {
    const kind = section === "attractions" ? "ATTRACTION" : "UNIVERSITY";
    for (const e of manifest[section] ?? []) {
      const label = `${e.state} · ${e.name}`;
      const st = byName.get((e.state ?? "").trim().toLowerCase());
      if (!st) { out.push(unknown(section, e.state ?? "(missing state)")); continue; }
      const listed = (kind === "ATTRACTION" ? st.touristAttractions : st.notableInstitutions).some((n) => n.toLowerCase() === (e.name ?? "").trim().toLowerCase());
      const row = places.find((p) => p.stateId === st.id && p.kind === kind && p.name.toLowerCase() === (e.name ?? "").trim().toLowerCase());
      if (!e.name?.trim() || (!listed && !row)) { out.push({ section, target: label, action: "error", reason: `"${e.name}" is not on ${st.name}'s list. Add it first (Admin → Attractions & universities), then import its photo.` }); continue; }
      const c = check(section, e, opts.fileExists);
      if ("error" in c) { out.push({ section, target: label, action: "error", reason: c.error }); continue; }
      const own = !!row?.imageUrl && row.imageStatus === "APPROVED";
      if (own && !opts.replace) { out.push({ section, target: label, action: "skip", reason: "Already has an approved photo (use --replace to overwrite)." }); continue; }
      out.push({ section, target: `${st.name} · ${row?.name ?? e.name.trim()}`, action: "save", ...c, note: own ? "replaces the current photo" : undefined });
    }
  }
  return out;
}

// ── Coverage ──

export type PhotoStatus = "APPROVED" | "PENDING" | "REJECTED" | "NONE" | "STALE" | "NO_NAME";
export interface Coverage { kind: string; total: number; counts: Record<PhotoStatus, number>; missing: string[] }

const blank = (): Record<PhotoStatus, number> => ({ APPROVED: 0, PENDING: 0, REJECTED: 0, NONE: 0, STALE: 0, NO_NAME: 0 });

/** How many of each picture are visible, waiting for approval, or still missing. "Missing" = not visible and not waiting. */
export function coverageReport(states: StateLite[], places: PlaceLite[]): Coverage[] {
  const gov = { kind: "Governor / FCT Minister portraits", total: states.length, counts: blank(), missing: [] as string[] };
  const house = { kind: "Government House / FCT Administration photos", total: states.length, counts: blank(), missing: [] as string[] };
  for (const s of states) {
    const stale = !!s.governorPhotoUrl && s.governorPhotoFor !== null && s.governorPhotoFor !== s.governorName;
    const g: PhotoStatus = !s.governorName ? "NO_NAME" : stale ? "STALE" : !s.governorPhotoUrl ? "NONE" : (s.governorPhotoStatus as PhotoStatus);
    gov.counts[g]++; if (g !== "APPROVED" && g !== "PENDING") gov.missing.push(s.name);
    const h: PhotoStatus = !s.governmentHousePhotoUrl ? "NONE" : (s.governmentHousePhotoStatus as PhotoStatus);
    house.counts[h]++; if (h !== "APPROVED" && h !== "PENDING") house.missing.push(s.name);
  }
  const place = (kind: "ATTRACTION" | "UNIVERSITY", title: string, names: (s: StateLite) => string[]): Coverage => {
    const c: Coverage = { kind: title, total: 0, counts: blank(), missing: [] };
    for (const s of states) for (const name of names(s)) {
      c.total++;
      const row = places.find((p) => p.stateId === s.id && p.kind === kind && p.name === name);
      const st: PhotoStatus = !row?.imageUrl ? "NONE" : (row.imageStatus as PhotoStatus);
      c.counts[st]++; if (st !== "APPROVED" && st !== "PENDING") c.missing.push(`${s.name} · ${name}`);
    }
    return c;
  };
  return [gov, house, place("ATTRACTION", "Tourist attractions", (s) => s.touristAttractions), place("UNIVERSITY", "Universities & institutions", (s) => s.notableInstitutions)];
}
