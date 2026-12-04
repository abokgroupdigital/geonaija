import prisma from "@/lib/prisma";
import { deleteStoredImage, storageConfig, uploadImage } from "@/lib/storage";
import { imageUrlAllowed } from "@/lib/images/commons";
import { buildCards, type AssetRow, type FallbackPhoto, type HomeCard, type HomepageCategory } from "./homepage-assets";
import type { Deps } from "./homepage-admin";

export const liveDeps = (): Deps => ({
  storage: storageConfig(),
  upload: uploadImage,
  remove: deleteStoredImage,
  find: (category) => prisma.homepageAsset.findUnique({ where: { category }, select: { id: true, imageUrl: true, storagePath: true } }),
  save: async (category, data, existing) => {
    if (existing) await prisma.homepageAsset.update({ where: { category }, data });
    else await prisma.homepageAsset.create({ data: { category, title: "", description: "", ...data } as never });
  },
});

export async function loadAssetRows(): Promise<AssetRow[]> {
  try {
    return await prisma.homepageAsset.findMany({ orderBy: [{ displayOrder: "asc" }, { category: "asc" }] });
  } catch (e) {
    // Before the migration has been applied, the homepage still works with the default cards.
    console.warn("[GeoNaija SI] homepage assets unavailable:", e instanceof Error ? e.message : e);
    return [];
  }
}

/** An approved, credited library photo of the right kind (used only when no homepage picture is active). */
async function libraryPhoto(kind: "UNIVERSITY" | "ATTRACTION"): Promise<FallbackPhoto | undefined> {
  try {
    const p = await prisma.place.findFirst({
      where: { kind, imageStatus: "APPROVED", imageUrl: { not: null }, imageCredit: { not: null }, isPublished: true },
      select: { name: true, imageUrl: true, imageAlt: true, imageCredit: true, imageLicense: true, imageSourceUrl: true, state: { select: { name: true } } },
      orderBy: { name: "asc" },
    });
    if (!p?.imageUrl || !p.imageCredit || !imageUrlAllowed(p.imageUrl)) return undefined;
    return { url: p.imageUrl, alt: p.imageAlt?.trim() || `${p.name}, ${p.state.name} State`, credit: p.imageCredit, license: p.imageLicense || "See source", sourceUrl: p.imageSourceUrl };
  } catch { return undefined; }
}

export async function loadHomeCards(): Promise<HomeCard[]> {
  const rows = await loadAssetRows();
  const needs = (c: HomepageCategory) => !rows.some((r) => r.category === c && r.isActive && r.imageUrl);
  const [uni, tour] = await Promise.all([needs("UNIVERSITIES") ? libraryPhoto("UNIVERSITY") : undefined, needs("TOURISM") ? libraryPhoto("ATTRACTION") : undefined]);
  return buildCards(rows, { ...(uni ? { UNIVERSITIES: uni } : {}), ...(tour ? { TOURISM: tour } : {}) });
}
