/**
 * Content verification rules: which published content still needs a human look. Pure functions (tests/verification.test.ts);
 * the /admin/verification page just loads rows and asks these questions.
 */
export interface PlaceCheck { name: string; imageUrl: string | null; imageCredit: string | null; imageLicense: string | null; imageStatus: string; description: string | null; isPublished: boolean }
export interface GovernorCheck { governorName: string | null; governorPhotoUrl: string | null; governorPhotoStatus: string; governorPhotoFor: string | null; governorPhotoLicense: string | null; governorPhotoCredit: string | null }
export interface NewsCheck { isPublished: boolean; source: string | null; sourceUrl: string | null; summary: string | null; imageUrl: string | null; imageCredit: string | null }

/** Problems with a place that is visible on the site. Hidden places are not checked. */
export function placeIssues(p: PlaceCheck): string[] {
  if (!p.isPublished) return [];
  const out: string[] = [];
  if (p.imageStatus === "APPROVED" && p.imageUrl && (!p.imageCredit || !p.imageLicense)) out.push("Shown photo has no credit or licence");
  if (!p.description) out.push("No description");
  return out;
}

/** An approved governor photo whose person is no longer the governor is already hidden by the site; flag it so it gets replaced. */
export function governorIssues(g: GovernorCheck): string[] {
  const out: string[] = [];
  if (g.governorPhotoStatus === "APPROVED" && g.governorPhotoUrl) {
    if (!g.governorName || g.governorPhotoFor?.trim().toLowerCase() !== g.governorName.trim().toLowerCase()) out.push(`Portrait was approved for “${g.governorPhotoFor ?? "?"}”, not the current governor — it is hidden`);
    else if (!g.governorPhotoCredit || !g.governorPhotoLicense) out.push("Portrait has no credit or licence");
  }
  return out;
}

export function newsIssues(n: NewsCheck): string[] {
  const out: string[] = [];
  if (!n.isPublished) return out;
  if (!n.source && !n.sourceUrl) out.push("No source named");
  if (!n.summary) out.push("No summary");
  if (n.imageUrl && !n.imageCredit) out.push("Image has no credit");
  return out;
}
