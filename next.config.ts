import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Admin image uploads go through a server action (max 4 MB file + form fields).
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
  images: {
    // Free-licence photos come from Wikimedia Commons; your own uploads can live in /public/images
    // or Supabase Storage.
    remotePatterns: [
      { protocol: "https", hostname: "upload.wikimedia.org" },
      { protocol: "https", hostname: "thumb.wikimedia.org" }, // Commons thumbnails are served from here
      { protocol: "https", hostname: "*.wikimedia.org" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
  async headers() {
    return [
      // Baseline hardening for every response (no CSP here: it needs a full audit of Clerk, GA and map tile hosts first).
      { source: "/:path*", headers: [{ key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "SAMEORIGIN" }] },
      // The worker file and manifest must never be stuck in an HTTP cache, or updates would not reach installed users.
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }, { key: "Content-Type", value: "application/javascript; charset=utf-8" }, { key: "Service-Worker-Allowed", value: "/" }] },
      { source: "/offline.html", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
  async redirects() {
    return [
      { source: "/quiz", destination: "/games/quiz", permanent: true },
      { source: "/puzzle", destination: "/games/puzzle", permanent: true },
      { source: "/ai", destination: "/si", permanent: true },
      { source: "/learn/:path*", destination: "/", permanent: true }, // Learn section removed
      { source: "/offline", destination: "/offline.html", permanent: false }, // one offline page: the static, dependency-free one the service worker precaches
      { source: "/game", destination: "/games/find-state", permanent: true },
    ];
  },
};

export default nextConfig;