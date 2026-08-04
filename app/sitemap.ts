import type { MetadataRoute } from "next";
import { prisma } from "@/lib/prisma";
import { slugifyStateName } from "@/lib/slugify";

const BASE_URL = "https://geonaija.com";

// Re-generate this sitemap at most once per hour (ISR for sitemap.ts).
// Keeps it fresh as states are added/edited without needing a full
// redeploy, while avoiding a DB hit on every single crawler request.
export const revalidate = 3600;

// Static, hand-maintained routes. Add any other public page here
// (e.g. /about, /contact, /privacy) as they're built.
const staticRoutes: MetadataRoute.Sitemap = [
  {
    url: BASE_URL,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 1,
  },
  {
    url: `${BASE_URL}/explore`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.9,
  },
  {
    url: `${BASE_URL}/states`,
    lastModified: new Date(),
    changeFrequency: "daily",
    priority: 0.9,
  },
  {
    url: `${BASE_URL}/quiz`,
    lastModified: new Date(),
    changeFrequency: "weekly",
    priority: 0.8,
  },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  let stateRoutes: MetadataRoute.Sitemap = [];

  try {
    const states = await prisma.state.findMany({
      select: { name: true, updatedAt: true },
    });

    stateRoutes = states.map((state) => ({
      url: `${BASE_URL}/states/${slugifyStateName(state.name)}`,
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

  return [...staticRoutes, ...stateRoutes];
}