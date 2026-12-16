/**
 * Separate address for the admin dashboard (e.g. admin.geonaija.com).
 * One deployment, one database: the proxy simply decides which paths each address may serve.
 * Set ADMIN_HOST to turn it on; leave it empty and /admin stays on the main address (local development).
 * Pure functions, unit-tested in tests/admin-host.test.ts. This is routing only: every admin page and action
 * still calls requireAdmin(), so a spoofed Host header can never grant access.
 */

/** Paths the admin address serves. Everything else is sent to the public site. */
export const ADMIN_HOST_PATHS = ["/admin", "/api/admin", "/sign-in", "/api/cron", "/icon", "/apple-icon", "/robots.txt"] as const;

/** Lower-cased host without a port: "Admin.GeoNaija.com:443" → "admin.geonaija.com". */
export const hostOnly = (h: string) => h.trim().toLowerCase().replace(/:\d+$/, "");

export const isAdminHost = (host: string | null | undefined, adminHost: string | null | undefined) =>
  !!host && !!adminHost && hostOnly(host) === hostOnly(adminHost);

const under = (path: string, prefix: string) => path === prefix || path.startsWith(`${prefix}/`);

/** Where the public site lives (used to send people away from the admin address). */
export const publicSiteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "https://geonaija.com").replace(/\/+$/, "");

export type HostRoute = { kind: "next" } | { kind: "redirect"; url: string };

export function routeByHost(i: { host: string; pathname: string; search: string; protocol: string; adminHost?: string | null; siteUrl: string }): HostRoute {
  if (!i.adminHost) return { kind: "next" };
  const adminOrigin = `${i.protocol}//${i.adminHost}`;
  if (isAdminHost(i.host, i.adminHost)) {
    if (i.pathname === "/") return { kind: "redirect", url: `${adminOrigin}/admin` };
    if (ADMIN_HOST_PATHS.some((p) => under(i.pathname, p))) return { kind: "next" };
    return { kind: "redirect", url: `${i.siteUrl}${i.pathname}${i.search}` };
  }
  if (under(i.pathname, "/admin")) return { kind: "redirect", url: `${adminOrigin}${i.pathname}${i.search}` };
  return { kind: "next" };
}

/** Absolute address on the admin host (https, or http for localhost testing), or just the path when no admin host is set. */
export function adminUrl(path: string, adminHost = process.env.ADMIN_HOST): string {
  if (!adminHost) return path;
  const local = hostOnly(adminHost).endsWith("localhost");
  return `${local ? "http" : "https"}://${adminHost}${path}`;
}
