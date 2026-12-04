/**
 * Only files in our own /images folder go through Next's image optimiser. Remote photos (Wikimedia,
 * Supabase Storage, anywhere else) are rendered as-is, so showing a photo never depends on
 * next.config.ts `images.remotePatterns` being up to date — a stale config can no longer crash a page.
 * (Wikimedia thumbnails are already resized, so little is lost.)
 */
export function isOptimisedHost(url: string): boolean {
  return url.startsWith("/") && !url.startsWith("//");
}

/** Removes tracking parameters Wikimedia appends (utm_*) so stored URLs are clean and stable. */
export function cleanImageUrl(url: string): string {
  try {
    const u = new URL(url);
    for (const k of [...u.searchParams.keys()]) if (/^utm_/i.test(k)) u.searchParams.delete(k);
    return u.toString();
  } catch { return url; }
}
