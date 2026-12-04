import type { Metadata } from "next";
import { publicSiteUrl } from "@/lib/admin-host";

/**
 * One place for GeoNaija's public identity: title, description, social-preview image, icons, theme colour.
 * The root layout, the web manifest and the homepage structured data all read from here, so they cannot drift apart.
 */
export const BRAND = {
  name: "GeoNaija",
  tagline: "Explore. Discover. Know Nigeria.",
  description:
    "Discover Nigeria through interactive maps, state information, history, culture, tourism, natural resources and educational resources.",
  themeColor: "#0A5C36", // GeoNaija's established green (also the manifest theme and the default primary)
  backgroundColor: "#F7F3EA", // warm ivory, the SI workspace canvas
  ogImage: {
    path: "/brand/og-image.jpg",
    width: 1200,
    height: 630,
    alt: "GeoNaija logo: a green map pin containing a G and the map of Nigeria, with the words Explore. Discover. Know Nigeria.",
  },
} as const;

/** The description the Branding table was created with. If Admin → Branding still holds it, nobody customised it. */
export const LEGACY_DEFAULT_DESCRIPTION = "The Ultimate Platform for Nigerian States, Governance, and Culture";

export const ICONS: NonNullable<Metadata["icons"]> = {
  icon: [
    { url: "/favicon.ico", sizes: "16x16 32x32 48x48" },
    { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
    { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
    { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
    { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
  ],
  apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
};

/** Admin → Branding may rename the site or rewrite the description; the shipped copy is used unless they did. */
export function buildMetadata(branding?: { siteName?: string | null; siteDescription?: string | null } | null): Metadata {
  const name = branding?.siteName?.trim() || BRAND.name;
  const custom = branding?.siteDescription?.trim();
  const description = custom && custom !== LEGACY_DEFAULT_DESCRIPTION ? custom : BRAND.description;
  const title = `${name} | ${BRAND.tagline}`;
  const image = { url: BRAND.ogImage.path, width: BRAND.ogImage.width, height: BRAND.ogImage.height, alt: BRAND.ogImage.alt };
  return {
    metadataBase: new URL(publicSiteUrl()), // makes every image/canonical URL below absolute https
    title: { default: title, template: `%s | ${name}` },
    description,
    applicationName: name,
    keywords: ["Nigeria", "Nigerian states", "interactive map of Nigeria", "natural resources", "Nigerian history", "tourism in Nigeria", "governors", "learn Nigeria", "GeoNaija"],
    alternates: { canonical: "./" }, // each page names itself as canonical
    icons: ICONS,
    appleWebApp: { capable: true, title: name, statusBarStyle: "default" },
    openGraph: { type: "website", url: "./", siteName: name, title, description, locale: "en_NG", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [{ url: BRAND.ogImage.path, alt: BRAND.ogImage.alt }] },
  };
}

/** Organization + WebSite structured data for the homepage (schema.org JSON-LD). */
export function websiteJsonLd(siteUrl = publicSiteUrl()) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Organization", "@id": `${siteUrl}/#organization`, name: BRAND.name, url: `${siteUrl}/`, slogan: BRAND.tagline, logo: { "@type": "ImageObject", url: `${siteUrl}/icon-512.png`, width: 512, height: 512 } },
      { "@type": "WebSite", "@id": `${siteUrl}/#website`, url: `${siteUrl}/`, name: BRAND.name, description: BRAND.description, inLanguage: "en-NG", publisher: { "@id": `${siteUrl}/#organization` } },
    ],
  };
}

/** JSON for a <script type="application/ld+json"> tag: "<" is escaped so the data can never close the tag. */
export const jsonLdString = (data: unknown) => JSON.stringify(data).replace(/</g, "\\u003c");
