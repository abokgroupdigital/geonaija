import { cache } from "react";
import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";

export interface NewsFilters { category?: string; stateId?: string }

export const TAG_NEWS = "news";

// Cached for a minute; admin publish/edit/delete call updateTag("news") so changes show immediately.
// (Dates are stored as JSON, i.e. ISO strings — formatDate() below accepts both.)
const loadNews = unstable_cache(
  async (category: string, stateId: string, take: number) =>
    prisma.newsArticle.findMany({
      where: { isPublished: true, ...(category ? { category } : {}), ...(stateId ? { stateId } : {}) },
      orderBy: [{ isPinned: "desc" }, { publishedAt: "desc" }],
      take,
    }),
  ["news-list"], { tags: [TAG_NEWS], revalidate: 60 },
);

/** Published articles, pinned first then newest. Never throws: an un-migrated database just shows "no news yet". Failures are not cached. */
export async function getPublishedNews(filters: NewsFilters = {}, take = 30) {
  try {
    const articles = await loadNews(filters.category ?? "", filters.stateId ?? "", take);
    return { articles, ok: true as const };
  } catch (e) {
    console.warn("[GeoNaija] News unavailable (run `npm run db:migrate`?):", e instanceof Error ? e.message : e);
    return { articles: [], ok: false as const };
  }
}

const loadArticle = unstable_cache(async (slug: string) => prisma.newsArticle.findFirst({ where: { slug, isPublished: true } }), ["news-article"], { tags: [TAG_NEWS], revalidate: 60 });

/** One published article; the page and its metadata both ask for it, so it is de-duplicated per request. */
export const getPublishedArticle = cache(async (slug: string) => {
  try { return await loadArticle(slug); } catch { return null; }
});

/** Paragraphs for display. Content is plain text (React escapes it) — blank line = new paragraph. */
export const paragraphs = (content: string) => content.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);

export const formatDate = (d: Date | null | undefined) => (d ? new Date(d).toLocaleDateString("en-NG", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }) : "");
