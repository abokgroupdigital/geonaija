import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";
import type { Place } from "@/generated/prisma/client";

/**
 * Cached reads for PUBLIC content (states, resources, branding, headline counts).
 * Admin saves call `invalidatePublicContent()` (lib/revalidate.ts), so edits still appear immediately;
 * the `revalidate` window is only the safety net for changes made outside the admin (seed, updater, SQL).
 * Nothing user-specific may ever be read through this file.
 */
export const TAG_STATES = "states";
export const TAG_RESOURCES = "resources";
export const TAG_BRANDING = "branding";
const FIVE_MIN = 300;

// Columns added by the images migration. If the database has not been migrated yet, reads fall back
// to omitting them so the site keeps working (run `npm run db:migrate` to enable photos).
const IMAGE_COLUMNS = { imageUrl: true, imageCredit: true, imageLicense: true, imageSourceUrl: true, imageStatus: true, governorPhotoLicense: true, governorPhotoSourceUrl: true, governorPhotoStatus: true, governorPhotoFor: true, governorParty: true, governorAssumedOffice: true,
  // profile v2 columns (migration 20261201000000_state_profile_v2)
  governorTitle: true, deputyGovernorName: true, slogan: true, lgaCount: true, senatorialDistricts: true, officialWebsite: true, industries: true, majorRoads: true, airports: true, railways: true, waterways: true, governmentOffices: true, imageAlt: true } as const;
// Columns added by 20261211000000_state_geography. On a database that has not run it, the profile still renders without them.
const GEOGRAPHY_COLUMNS = { populationYear: true, populationBasis: true, populationSource: true, populationSourceUrl: true, populationVerifiedAt: true, landAreaSource: true, landAreaVerifiedAt: true, majorTowns: true, neighbouringStates: true, editorialNotes: true } as const;
// Added by 20261212000000_government_house_photo.
const GOVERNMENT_HOUSE_COLUMNS = { governmentHousePhotoUrl: true, governmentHousePhotoCredit: true, governmentHousePhotoLicense: true, governmentHousePhotoSourceUrl: true, governmentHousePhotoStatus: true } as const;
const RESOURCE_V2_COLUMNS = { imageLicense: true, imageSourceUrl: true, imageAlt: true } as const;

function schemaBehind(e: unknown): boolean {
  const code = (e as { code?: string } | null)?.code;
  const msg = e instanceof Error ? e.message : String(e);
  return code === "P2021" || code === "P2022" || /does not exist in the current database|column .* does not exist|relation .*places.* does not exist/i.test(msg);
}

async function loadState(where: { id: string } | { name: string }) {
  try {
    return await prisma.state.findUnique({
      where,
      include: {
        resources: true, places: { orderBy: [{ kind: "asc" }, { name: "asc" }] },
        lgas: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }, faqs: { orderBy: { sortOrder: "asc" } }, references: { orderBy: { sortOrder: "asc" } },
      },
    });
  } catch (e) {
    if (!schemaBehind(e)) throw e;
    // Tier 1b: only the Government House photo migration (20261212000000) is missing. Everything else keeps working.
    try {
      const s1 = await prisma.state.findUnique({
        where, omit: GOVERNMENT_HOUSE_COLUMNS,
        include: { resources: true, places: { orderBy: [{ kind: "asc" }, { name: "asc" }] }, lgas: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }, faqs: { orderBy: { sortOrder: "asc" } }, references: { orderBy: { sortOrder: "asc" } } },
      });
      if (s1) console.warn("[GeoNaija] Government House photos are hidden until the database is migrated: run `npm run db:migrate`.");
      return s1;
    } catch (e1) {
      if (!schemaBehind(e1)) throw e1;
    }
    // Tier 2: the geography migration (20261211000000_state_geography) is missing too. Everything else, photos included, keeps working.
    try {
      console.warn("[GeoNaija] LGAs, FAQs and sources are hidden until the database is migrated: run `npm run db:migrate`.");
      const s2 = await prisma.state.findUnique({ where, omit: { ...GEOGRAPHY_COLUMNS, ...GOVERNMENT_HOUSE_COLUMNS }, include: { resources: true, places: { orderBy: [{ kind: "asc" }, { name: "asc" }] } } });
      return s2 && { ...s2, lgas: [], faqs: [], references: [] };
    } catch (e2) {
      if (!schemaBehind(e2)) throw e2;
    }
    // Tier 3: the older photo migration is missing as well.
    console.warn("[GeoNaija] Photos and place details are disabled until the database is migrated: run `npm run db:migrate`.");
    const s = await prisma.state.findUnique({ where, omit: { ...IMAGE_COLUMNS, ...GEOGRAPHY_COLUMNS, ...GOVERNMENT_HOUSE_COLUMNS }, include: { resources: { omit: RESOURCE_V2_COLUMNS } } });
    if (!s) return null;
    return { ...s, lgas: [], faqs: [], references: [], resources: s.resources.map((r) => ({ ...r, imageLicense: null, imageSourceUrl: null, imageAlt: null })), imageUrl: null, imageCredit: null, imageLicense: null, imageSourceUrl: null, imageStatus: "NONE" as const, governorPhotoLicense: null, governorPhotoSourceUrl: null, governorPhotoStatus: "NONE" as const, governorPhotoFor: null, governorParty: null, governorAssumedOffice: null, governorTitle: null, deputyGovernorName: null, slogan: null, lgaCount: null, senatorialDistricts: null, officialWebsite: null, industries: [] as string[], majorRoads: [] as string[], airports: [] as string[], railways: [] as string[], waterways: [] as string[], governmentOffices: [] as string[], imageAlt: null, places: [] as Place[] };
  }
}

// NOTE: unstable_cache stores JSON, so Date columns come back as ISO strings. The only Date the UI reads
// (governorAssumedOffice) is already passed through `new Date(...)` in lib/state-profile.ts.
export const getStateByNameCached = unstable_cache(async (name: string) => loadState({ name }), ["state-by-name"], { tags: [TAG_STATES], revalidate: FIVE_MIN });
export const getStateByIdCached = unstable_cache(async (id: string) => loadState({ id }), ["state-by-id"], { tags: [TAG_STATES], revalidate: FIVE_MIN });

export const getStatesLiteCached = unstable_cache(
  async () => prisma.state.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ["states-lite"], { tags: [TAG_STATES], revalidate: FIVE_MIN },
);

type Banner = { url: string; credit: string | null; license: string | null };
const loadBanners = unstable_cache(async (): Promise<Record<string, Banner>> => {
  const rows = await prisma.state.findMany({ where: { imageStatus: "APPROVED", imageUrl: { not: null } }, select: { name: true, imageUrl: true, imageCredit: true, imageLicense: true } });
  return Object.fromEntries(rows.map((r) => [r.name, { url: r.imageUrl!, credit: r.imageCredit, license: r.imageLicense }]));
}, ["state-banners"], { tags: [TAG_STATES], revalidate: FIVE_MIN });

/** Never throws: on an un-migrated database the cards simply have no photo. (Errors are not cached.) */
export async function getStateBannersCached(): Promise<Record<string, Banner>> {
  try { return await loadBanners(); } catch (e) {
    console.warn("[GeoNaija] State banners unavailable:", e instanceof Error ? e.message : e);
    return {};
  }
}

export const getAllResourcesCached = unstable_cache(
  async () => prisma.resource.findMany({ include: { state: { select: { name: true, geopoliticalZone: true } } }, orderBy: { name: "asc" } }),
  ["all-resources"], { tags: [TAG_RESOURCES, TAG_STATES], revalidate: FIVE_MIN },
);

export const getStatsCached = unstable_cache(async () => {
  const [statesWithData, totalResources] = await Promise.all([prisma.state.count(), prisma.resource.count()]);
  return { statesWithData, totalResources };
}, ["home-stats"], { tags: [TAG_RESOURCES, TAG_STATES], revalidate: 3600 });

/** Saved branding (Admin → Branding), or null when none is saved or the database is unavailable. Never throws. */
const loadBranding = unstable_cache(async () => prisma.brandingConfig.findUnique({ where: { id: "main" } }), ["branding-main"], { tags: [TAG_BRANDING], revalidate: FIVE_MIN });
export async function getBrandingCached() {
  try { return await loadBranding(); } catch { return null; }
}

// ── Learn (NERDC curriculum). Seeded content, read-only for the public. ──
export const CURRICULUM_LEVELS = ["JSS1", "JSS2", "JSS3", "SS1", "SS2", "SS3"] as const;
export type CurriculumLevelId = (typeof CURRICULUM_LEVELS)[number];
const TERM_ORDER: Record<string, number> = { FIRST: 1, SECOND: 2, THIRD: 3 };

/** One entry per (level, subject) with its number of topics: the cards on /learn. */
export const getCurriculumOverviewCached = unstable_cache(async () => {
  const rows = await prisma.curriculumTopic.groupBy({ by: ["level", "subject"], _count: { _all: true } });
  return rows
    .map((r) => ({ subject: r.subject, level: r.level as string, count: r._count._all }))
    .sort((a, b) => CURRICULUM_LEVELS.indexOf(a.level as CurriculumLevelId) - CURRICULUM_LEVELS.indexOf(b.level as CurriculumLevelId) || a.subject.localeCompare(b.subject));
}, ["curriculum-overview"], { revalidate: 3600 });

/** Topics of one subject at one level, in teaching order (term, then week number). */
export const getCurriculumTopicsCached = unstable_cache(async (level: CurriculumLevelId, subject: string) => {
  const rows = await prisma.curriculumTopic.findMany({ where: { level, subject }, select: { id: true, title: true, term: true, week: true } });
  const wk = (w: string) => { const n = parseInt(w, 10); return Number.isNaN(n) ? Number.MAX_SAFE_INTEGER : n; };
  return rows.sort((a, b) => (TERM_ORDER[a.term] ?? 9) - (TERM_ORDER[b.term] ?? 9) || wk(a.week) - wk(b.week) || a.week.localeCompare(b.week));
}, ["curriculum-topics"], { revalidate: 3600 });
