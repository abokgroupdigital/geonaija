/**
 * GeoNaija SI homepage: the four "Discover GeoNaija" cards. Pure module (no database, no React) so every rule is
 * unit-tested. The text and links below are only DEFAULTS: an administrator's saved row (see /admin/si-homepage)
 * always wins, and the images are never part of the code: they are uploaded in the admin dashboard.
 */
import { z } from "zod";

export const HOMEPAGE_CATEGORIES = ["ATLAS", "RESOURCES", "UNIVERSITIES", "TOURISM"] as const;
export type HomepageCategory = (typeof HOMEPAGE_CATEGORIES)[number];
export const isHomepageCategory = (v: unknown): v is HomepageCategory => typeof v === "string" && (HOMEPAGE_CATEGORIES as readonly string[]).includes(v);

interface Default { title: string; description: string; /** where the card goes; null = asks GeoNaija SI */ href: string | null; ask: string | null; adminHint: string }
export const DEFAULTS: Record<HomepageCategory, Default> = {
  ATLAS: { title: "Interactive Atlas", description: "Explore Nigeria like never before. States, LGAs, facts and more.", href: "/#atlas", ask: null, adminHint: "A map of Nigeria showing the 36 states and the FCT." },
  RESOURCES: { title: "Resources Map", description: "Oil, gas, minerals, agriculture and solid mineral resources across Nigeria.", href: "/resources", ask: null, adminHint: "A Nigerian mineral, oil-and-gas or agricultural resources scene." },
  UNIVERSITIES: { title: "Universities", description: "Nigerian universities by state, courses, rankings and more.", href: null, ask: "Which universities are in each Nigerian state? List federal, state and private universities by region.", adminHint: "A real photograph of a Nigerian university campus." },
  TOURISM: { title: "Tourist Attractions", description: "Beautiful places, national parks, resorts and hidden gems.", href: "/states", ask: null, adminHint: "A real photograph of a Nigerian tourist destination." },
};

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optText = (max: number) => z.preprocess(blank, z.string().trim().max(max).optional());
const httpsUrl = z.preprocess(blank, z.string().trim().url().max(500).refine((u) => /^https:\/\//i.test(u), "Use an https:// address").optional());

/** Form fields of one card. Booleans arrive as "true"/"false"/"on". */
export const HomepageAssetSchema = z.object({
  title: z.string().trim().min(2, "Enter a title").max(80),
  description: z.string().trim().min(2, "Enter a short description").max(200),
  altText: optText(300),
  imageCredit: optText(200),
  imageLicense: optText(200),
  sourceUrl: httpsUrl,
  isActive: z.preprocess((v) => v === true || v === "true" || v === "on", z.boolean()),
});
export type HomepageAssetFields = z.infer<typeof HomepageAssetSchema>;

/** A photo on the public homepage needs alt text and a credit + licence, exactly like every other GeoNaija photo. */
export function assetPhotoError(hasImage: boolean, f: Pick<HomepageAssetFields, "altText" | "imageCredit" | "imageLicense">): string | null {
  if (!hasImage) return null;
  if (!f.altText) return "Add alternative text describing what the picture shows.";
  if (!f.imageCredit || !f.imageLicense) return "A photo needs a credit and a licence (e.g. “Own work”).";
  return null;
}

export interface AssetRow {
  category: HomepageCategory; title: string; description: string; imageUrl: string | null; altText: string | null;
  imageCredit: string | null; imageLicense: string | null; sourceUrl: string | null; isActive: boolean; displayOrder: number;
}
export interface FallbackPhoto { url: string; alt: string; credit: string; license: string; sourceUrl: string | null }

export interface CardImage { url: string; alt: string; credit: string | null; license: string | null; sourceUrl: string | null }
export interface HomeCard {
  category: HomepageCategory; title: string; description: string; href: string | null; ask: string | null;
  image: CardImage | null; /** true when the picture is an approved library photo, not one chosen on the homepage screen */ fromLibrary: boolean;
}

/**
 * Merges the saved rows with the defaults. An inactive row hides ONLY its picture (the card itself stays, so the
 * homepage never loses a tool); then the approved library photo, if one exists, fills in for Universities and Tourism.
 */
export function buildCards(rows: AssetRow[], fallbacks: Partial<Record<HomepageCategory, FallbackPhoto>> = {}): HomeCard[] {
  const order = new Map(HOMEPAGE_CATEGORIES.map((c, i) => [c, i]));
  return HOMEPAGE_CATEGORIES.map((category) => {
    const row = rows.find((r) => r.category === category);
    const d = DEFAULTS[category];
    const own: CardImage | null = row && row.isActive && row.imageUrl ? { url: row.imageUrl, alt: row.altText?.trim() || `${row.title}: GeoNaija`, credit: row.imageCredit, license: row.imageLicense, sourceUrl: row.sourceUrl } : null;
    const fb = !own ? fallbacks[category] : undefined;
    return {
      category, title: row?.title || d.title, description: row?.description || d.description, href: d.href, ask: d.ask,
      image: own ?? (fb ? { url: fb.url, alt: fb.alt, credit: fb.credit, license: fb.license, sourceUrl: fb.sourceUrl } : null),
      fromLibrary: !own && !!fb,
      _o: row?.displayOrder ?? 0, _i: order.get(category) ?? 0,
    };
  }).sort((a, b) => a._o - b._o || a._i - b._i).map(({ _o, _i, ...c }) => { void _o; void _i; return c; });
}
