import type { MetadataRoute } from "next";
import { headers } from "next/headers";
import { isAdminHost } from "@/lib/admin-host";

const BASE_URL = "https://geonaija.com";

export default async function robots(): Promise<MetadataRoute.Robots> {
  // The admin address is never indexed.
  if (isAdminHost((await headers()).get("host"), process.env.ADMIN_HOST)) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/sign-in", "/sign-up"],
    },
    sitemap: `${BASE_URL}/sitemap.xml`,
    host: BASE_URL,
  };
}
