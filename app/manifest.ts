import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/seo";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: BRAND.name,
    short_name: BRAND.name,
    description: BRAND.description,
    lang: "en-NG",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui"],
    orientation: "any",
    background_color: BRAND.backgroundColor,
    theme_color: BRAND.themeColor,
    categories: ["education", "travel", "reference"],
    shortcuts: [
      { name: "GeoNaija SI", short_name: "SI", description: "Ask GeoNaija System Intelligence", url: "/si", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Explore states", short_name: "States", url: "/states", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
      { name: "Games", short_name: "Games", url: "/games", icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }] },
    ],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
