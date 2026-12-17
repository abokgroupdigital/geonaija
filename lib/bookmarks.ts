/** Saved pages. Pure helpers (unit-tested in tests/bookmarks.test.ts); the API route does the database work. */

export const MAX_BOOKMARKS = 200;

// Only public site pages can be saved: never admin, API, sign-in or the account pages themselves.
const BLOCKED = [/^\/admin(\/|$)/, /^\/api(\/|$)/, /^\/sign-(in|up)(\/|$)/, /^\/bookmarks(\/|$)/, /^\/profile(\/|$)/];

/** A safe on-site path ("/states/kano"), or null. Query string and #fragment are dropped; no other hosts, no "//". */
export function cleanBookmarkPath(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const p = input.trim().split("#")[0].split("?")[0];
  if (p.length < 1 || p.length > 200) return null;
  if (!/^\/[A-Za-z0-9\-._~%/]*$/.test(p) || p.startsWith("//") || p.includes("..")) return null;
  if (BLOCKED.some((re) => re.test(p))) return null;
  return p.length > 1 && p.endsWith("/") ? p.slice(0, -1) : p;
}

/** A short plain-text title; falls back to the given text when empty. */
export function cleanBookmarkTitle(input: unknown, fallback: string): string {
  const t = typeof input === "string" ? input.replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) : "";
  return t || fallback;
}

/** "/states/akwa-ibom" → "Akwa Ibom" when the title is missing. */
export function titleFromPath(path: string): string {
  const last = path.split("/").filter(Boolean).pop();
  if (!last) return "Home";
  let s = last;
  try { s = decodeURIComponent(last); } catch { /* keep the raw segment */ }
  return s.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}
