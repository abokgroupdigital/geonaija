import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";

const BASE_URL = "https://geonaija.com";

// Re-generate this sitemap at most once per hour (ISR for sitemap.ts).
// Keeps it fresh as states are added/edited without needing a full
// redeploy, while avoiding a DB hit on every single crawler request.
export const revalidate = 3600;

// Static, hand-maintained routes. Add any other public page here
// (e.g. /about, /contact, /privacy) as they're built.
const now = new Date();
const route = (path: string, changeFrequency: "daily" | "weekly" | "monthly", priority: number) => ({
  url: `${BASE_URL}${path}`,
  lastModified: now,
  changeFrequency,
  priority,
});

// Only routes that actually exist (the old list pointed at /explore, which 404s, and /quiz, which redirects).
const staticRoutes: MetadataRoute.Sitemap = [
  route("", "daily", 1),
  route("/states", "daily", 0.9),
  route("/resources", "weekly", 0.8),
  route("/compare", "weekly", 0.7),
  route("/games", "weekly", 0.8),
  route("/news", "daily", 0.8),
  route("/si", "weekly", 0.8),
  route("/life", "weekly", 0.5),
  route("/games/life", "weekly", 0.7),
  route("/about", "monthly", 0.5),
  route("/contact", "monthly", 0.4),
  route("/support", "monthly", 0.4),
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let stateRoutes: MetadataRoute.Sitemap = [];

  try {
    const states = await prisma.state.findMany({
      select: { name: true, updatedAt: true },
    });

    stateRoutes = states.map((state) => ({
      url: `${BASE_URL}/states/${encodeURIComponent(state.name)}`,
      lastModified: state.updatedAt ?? new Date(),
      changeFrequency: "weekly",
      priority: 0.8,
    }));
  } catch (error) {
    // If the DB is unreachable at build/revalidate time, fail soft:
    // ship the static routes rather than crashing the whole sitemap
    // (and by extension every page that depends on a successful build).
    console.error("sitemap: failed to load states from the database", error);
  }

  let newsRoutes: MetadataRoute.Sitemap = [];
  try {
    const articles = await prisma.newsArticle.findMany({ where: { isPublished: true }, select: { slug: true, updatedAt: true }, orderBy: { publishedAt: "desc" }, take: 500 });
    newsRoutes = articles.map((a) => ({ url: `${BASE_URL}/news/${a.slug}`, lastModified: a.updatedAt, changeFrequency: "weekly", priority: 0.6 }));
  } catch (error) {
    console.error("sitemap: failed to load news from the database", error);
  }

  return [...staticRoutes, ...stateRoutes, ...newsRoutes];
}