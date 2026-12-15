/**
 * Pure helpers + validation for the admin content tools (news, media library, branding, photos).
 * No database access here, so everything in this file is unit-tested (tests/content.test.ts).
 */
import { z } from "zod";
import { imageUrlAllowed } from "@/lib/images/commons";

export const NEWS_CATEGORIES = ["Politics", "Governance", "Economy", "Education", "Tourism", "Culture", "Infrastructure", "Security", "Health", "Environment", "General"] as const;
export const MEDIA_CATEGORIES = ["State Images", "Governors", "Tourist Attractions", "Universities", "Schools", "News", "Branding", "Other"] as const;
export const INSTITUTION_TYPES = ["University", "Polytechnic", "College of Education", "School", "Other"] as const;
export const OWNERSHIPS = ["Federal", "State", "Private"] as const;

/** "Lagos Tech Hub opens!" → "lagos-tech-hub-opens". Accents and punctuation are removed; never returns "". */
export function slugify(input: string): string {
  const s = input.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80).replace(/-+$/g, "");
  return s || "article";
}

/** Returns `base`, or base-2, base-3 … until `taken` says it is free. */
export function uniqueSlug(base: string, taken: (slug: string) => boolean): string {
  if (!taken(base)) return base;
  for (let i = 2; i < 1000; i++) if (!taken(`${base}-${i}`)) return `${base}-${i}`;
  return `${base}-${Date.now()}`;
}

const blank = (v: unknown) => (typeof v === "string" && v.trim() === "" ? undefined : v);
const optText = (max: number) => z.preprocess(blank, z.string().trim().max(max).optional());
/** A photo address: an https URL, or a file under /images/ in this project. Nothing else (no javascript:, data: …). */
export const imageUrlField = z.preprocess(blank, z.string().trim().max(2000).refine(imageUrlAllowed, "Use an https:// address or a file under /images/ (e.g. /images/states/kano.jpg)").optional());
const httpsUrl = z.preprocess(blank, z.string().trim().max(2000).url().refine((u) => u.startsWith("https://"), "Must start with https://").optional());
/** One item per line in a textarea → trimmed, non-empty array (used for roads, airports, industries …). */
export const lines = z.preprocess((v) => (typeof v === "string" ? v.split(/\r?\n/).map((x) => x.trim()).filter(Boolean) : []), z.array(z.string().max(200)).max(30));
const optInt = (min: number, max: number) => z.preprocess(blank, z.coerce.number().int().min(min).max(max).optional());
const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const NewsSchema = z.object({
  id: optText(60),
  title: z.string().trim().min(5, "Title is too short").max(200),
  slug: optText(100),
  content: z.string().trim().min(20, "Write at least a couple of sentences").max(50_000),
  summary: optText(400),
  category: z.enum(NEWS_CATEGORIES),
  stateId: optText(60),
  imageUrl: imageUrlField,
  imageCredit: optText(200),
  source: optText(200),
  sourceUrl: httpsUrl,
  isBreaking: checkbox,
  isPinned: checkbox,
  publish: checkbox,
});
export type NewsInput = z.infer<typeof NewsSchema>;

export const MediaSchema = z.object({
  filename: z.string().trim().min(1).max(200),
  url: z.string().trim().max(2000).refine(imageUrlAllowed, "Use an https:// address or a file under /images/"),
  category: z.enum(MEDIA_CATEGORIES),
  dimensions: optText(40),
  fileSize: z.preprocess(blank, z.coerce.number().int().min(0).max(500_000_000).optional()),
  photographer: optText(200),
  license: optText(200),
  description: optText(1000),
});

const hex = z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, "Use a colour like #0A5C36");
export const SOCIAL_KEYS = ["x", "facebook", "instagram", "youtube", "linkedin", "whatsapp"] as const;
export const BrandingSchema = z.object({
  siteName: z.string().trim().min(2).max(60),
  siteDescription: z.string().trim().min(5).max(300),
  primaryColor: hex,
  secondaryColor: hex,
  logoLightUrl: imageUrlField,
  logoDarkUrl: imageUrlField,
  faviconUrl: imageUrlField,
  contactEmail: z.preprocess(blank, z.string().trim().email().max(200).optional()),
  phoneNumber: optText(40),
  x: httpsUrl, facebook: httpsUrl, instagram: httpsUrl, youtube: httpsUrl, linkedin: httpsUrl, whatsapp: httpsUrl,
});

/** Social links are stored as JSON text; empty ones are left out. */
export function packSocialLinks(v: Partial<Record<(typeof SOCIAL_KEYS)[number], string | undefined>>): string | null {
  const o: Record<string, string> = {};
  for (const k of SOCIAL_KEYS) if (v[k]) o[k] = v[k]!;
  return Object.keys(o).length ? JSON.stringify(o) : null;
}
/** Never throws: bad or hand-edited JSON just means "no links". Only https links survive. */
export function parseSocialLinks(json: string | null | undefined): Partial<Record<(typeof SOCIAL_KEYS)[number], string>> {
  if (!json) return {};
  try {
    const raw = JSON.parse(json) as Record<string, unknown>;
    const out: Partial<Record<(typeof SOCIAL_KEYS)[number], string>> = {};
    for (const k of SOCIAL_KEYS) if (typeof raw[k] === "string" && (raw[k] as string).startsWith("https://")) out[k] = raw[k] as string;
    return out;
  } catch { return {}; }
}

export const StateContentSchema = z.object({
  stateId: z.string().min(1),
  imageUrl: imageUrlField,
  imageCredit: optText(200),
  imageLicense: optText(200),
  imageSourceUrl: httpsUrl,
  governorName: optText(120),
  governorParty: optText(80),
  governorAssumedOffice: z.preprocess(blank, z.coerce.date().min(new Date("1999-01-01")).max(new Date(Date.now() + 86_400_000)).optional()),
  governorProfile: optText(5000),
  governorPhotoUrl: imageUrlField,
  governorPhotoCredit: optText(200),
  governorPhotoLicense: optText(200),
  governorPhotoSourceUrl: httpsUrl,
  // Profile v2
  imageAlt: optText(300),
  governorTitle: optText(40),
  deputyGovernorName: optText(120),
  slogan: optText(120),
  officialWebsite: httpsUrl,
  lgaCount: optInt(1, 100),
  senatorialDistricts: optInt(1, 10),
  contactAddress: optText(500),
  contactPhone: optText(60),
  contactEmail: z.preprocess(blank, z.string().trim().email().max(200).optional()),
  industries: lines, majorRoads: lines, airports: lines, railways: lines, waterways: lines, governmentOffices: lines,
});

/** The two photo-only forms on /admin/content (they never touch the rest of the state profile). */
export const StatePhotoSchema = z.object({
  stateId: z.string().min(1),
  imageUrl: imageUrlField,
  imageCredit: optText(200),
  imageLicense: optText(200),
  imageSourceUrl: httpsUrl,
});
export const GovernmentHousePhotoSchema = z.object({
  stateId: z.string().min(1),
  photoUrl: imageUrlField,
  credit: optText(200),
  license: optText(200),
  sourceUrl: httpsUrl,
});
export const GovernorPhotoSchema = z.object({
  stateId: z.string().min(1),
  governorName: z.string().trim().min(1, "Enter the governor's name.").max(120),
  photoUrl: imageUrlField,
  credit: optText(200),
  license: optText(200),
  sourceUrl: httpsUrl,
});

export const PLACE_KINDS = ["ATTRACTION", "FESTIVAL", "INDUSTRY", "UNIVERSITY"] as const;
export const PLACE_KIND_LABEL: Record<(typeof PLACE_KINDS)[number], string> = { ATTRACTION: "Tourist attraction", FESTIVAL: "Cultural festival", INDUSTRY: "Industry / landmark site", UNIVERSITY: "Higher institution" };

export const PlaceSchema = z.object({
  id: z.string().min(1),
  description: optText(3000),
  location: optText(200),
  gpsCoords: z.preprocess(blank, z.string().trim().regex(/^-?\d{1,2}(\.\d+)?\s*,\s*-?\d{1,3}(\.\d+)?$/, "Use latitude, longitude — e.g. 6.4541, 3.3947").optional()),
  operatingHours: optText(200),
  admissionFee: optText(200),
  institutionType: z.preprocess(blank, z.enum(INSTITUTION_TYPES).optional()),
  ownership: z.preprocess(blank, z.enum(OWNERSHIPS).optional()),
  website: httpsUrl,
  established: z.preprocess(blank, z.coerce.number().int().min(1800).max(new Date().getFullYear()).optional()),
  imageUrl: imageUrlField,
  imageCredit: optText(200),
  imageLicense: optText(200),
  imageSourceUrl: httpsUrl,
  imageAlt: optText(300),
  isPublished: checkbox,
});

/** A new attraction, festival or landmark industry added by an admin (universities use InstitutionSchema). */
export const PlaceCreateSchema = z.object({
  stateId: z.string().min(1, "Choose a state"),
  kind: z.enum(["ATTRACTION", "FESTIVAL", "INDUSTRY"]),
  name: z.string().trim().min(3, "Name is too short").max(200),
  location: optText(200),
  description: optText(3000),
});

export const ResourceImageSchema = z.object({
  id: z.coerce.number().int().positive(),
  description: optText(3000),
  locationWithinState: optText(200),
  imageUrl: imageUrlField,
  imageCredit: optText(200),
  imageLicense: optText(200),
  imageSourceUrl: httpsUrl,
  imageAlt: optText(300),
});

/** A photo saved by an admin needs both credit and licence (the site always shows them). */
export function photoMetaError(url: string | undefined, credit: string | undefined, license: string | undefined): string | null {
  if (!url) return null;
  return credit && license ? null : "A photo needs a credit and a licence (e.g. “Own work”).";
}

/** A new university / polytechnic / college / school added by an admin (stored as a Place of kind UNIVERSITY). */
export const InstitutionSchema = z.object({
  stateId: z.string().min(1, "Choose a state"),
  name: z.string().trim().min(3, "Name is too short").max(200),
  institutionType: z.enum(INSTITUTION_TYPES),
  ownership: z.preprocess(blank, z.enum(OWNERSHIPS).optional()),
  location: optText(200),
  website: httpsUrl,
  established: z.preprocess(blank, z.coerce.number().int().min(1800).max(new Date().getFullYear()).optional()),
  description: optText(3000),
});

/** "schools" = type School; "universities" = every other higher-education type (and untyped, e.g. rows from the photo fetcher). */
export type InstitutionSection = "universities" | "schools";
export const inSection = (type: string | null | undefined, section: InstitutionSection) => (section === "schools" ? type === "School" : type !== "School");

const HEX6 = /^#[0-9a-fA-F]{6}$/;
/** CSS that applies the saved brand colours site-wide, or null if they are not valid hex colours (nothing else is ever injected). */
export function brandCss(primary: string | null | undefined, secondary: string | null | undefined): string | null {
  if (!primary || !secondary || !HEX6.test(primary) || !HEX6.test(secondary)) return null;
  return `:root{--brand-primary:${primary};--brand-primary-dark:color-mix(in srgb,${primary} 72%,black);--brand-secondary:${secondary}}`;
}

// ── State geography (Admin → State data) ──
const geoLines = (max: number, each = 120) => z.preprocess((v) => (typeof v === "string" ? v.split(/\r?\n/).map((x) => x.trim()).filter(Boolean) : v ?? []), z.array(z.string().max(each)).max(max).transform((a) => [...new Set(a)]));
const geoInt = (min: number, max: number) => z.preprocess(blank, z.coerce.number().int().min(min).max(max).optional());

export const POPULATION_BASES = ["CENSUS", "PROJECTION", "ESTIMATE"] as const;
export const CHECK_ACTIONS = ["keep", "now", "clear"] as const;

/** Population and land area carry their own provenance: a figure with a basis needs its year and its source. */
export const StateGeographySchema = z.object({
  stateId: z.string().min(1),
  population: z.coerce.number().int().min(1).max(500_000_000),
  populationYear: geoInt(1900, 2100),
  populationBasis: z.preprocess(blank, z.enum(POPULATION_BASES).optional()),
  populationSource: optText(300),
  populationSourceUrl: httpsUrl,
  populationCheck: z.enum(CHECK_ACTIONS).default("keep"),
  landAreaKm2: z.coerce.number().min(1).max(1_000_000),
  landAreaSource: optText(400),
  landAreaCheck: z.enum(CHECK_ACTIONS).default("keep"),
  majorTowns: geoLines(40),
  neighbouringStates: geoLines(15),
  editorialNotes: optText(5000),
}).superRefine((d, ctx) => {
  if (d.populationBasis && !d.populationYear) ctx.addIssue({ code: "custom", path: ["populationYear"], message: "Say which year the population figure is for." });
  if (d.populationBasis && !d.populationSource) ctx.addIssue({ code: "custom", path: ["populationSource"], message: "Say where the population figure comes from." });
  if (d.populationYear && !d.populationBasis) ctx.addIssue({ code: "custom", path: ["populationBasis"], message: "Say whether it is a census count, a projection or an estimate." });
  if (d.populationCheck === "now" && !d.populationSource) ctx.addIssue({ code: "custom", path: ["populationCheck"], message: "A figure can only be marked as checked once its source is named." });
  if (d.landAreaCheck === "now" && !d.landAreaSource) ctx.addIssue({ code: "custom", path: ["landAreaCheck"], message: "An area can only be marked as checked once its source is named." });
});

export const LgaRowSchema = z.object({
  id: z.coerce.number().int().positive(),
  headquarters: optText(120),
  note: optText(1500),
});

export const LgaCreateSchema = z.object({ stateId: z.string().min(1), name: z.string().trim().min(2).max(120), headquarters: optText(120) });

export const FaqSchema = z.object({
  id: geoInt(1, 2_000_000_000),
  stateId: z.string().min(1),
  question: z.string().trim().min(5, "Write the question.").max(300),
  answer: z.string().trim().min(5, "Write the answer.").max(3000),
  sortOrder: z.preprocess(blank, z.coerce.number().int().min(0).max(999).default(100)),
});

export const ReferenceSchema = z.object({
  id: geoInt(1, 2_000_000_000),
  stateId: z.string().min(1),
  label: z.string().trim().min(3).max(300),
  publisher: optText(200),
  url: httpsUrl,
  accessedOn: z.preprocess(blank, z.coerce.date().optional()),
  sortOrder: z.preprocess(blank, z.coerce.number().int().min(0).max(999).default(100)),
});
