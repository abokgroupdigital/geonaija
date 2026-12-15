/** The measurement ID used when NEXT_PUBLIC_GA_ID is not set. A measurement ID is public (it is in every page's HTML), not a secret. */
export const DEFAULT_GA_ID = "G-JPN2CCSQGB";

const GA4_ID = /^G-[A-Z0-9]{6,14}$/;

/**
 * The Google Analytics measurement ID to use. NEXT_PUBLIC_ variables are copied into the page at BUILD time, and a value pasted
 * into Vercel often carries quotes, spaces or an invisible character, which silently stops tracking. So the value is cleaned,
 * and anything that is still not a GA4 ID (such as a GTM-… container or an old UA-… ID) falls back to the default, with a warning.
 */
export function resolveGaId(raw: string | undefined): { id: string; warning?: string } {
  const cleaned = (raw ?? "").replace(/[\u200B-\u200D\uFEFF]/g, "").trim().replace(/^(["'`])(.*)\1$/, "$2").trim().toUpperCase();
  if (!cleaned) return { id: DEFAULT_GA_ID };
  if (GA4_ID.test(cleaned)) return { id: cleaned };
  return { id: DEFAULT_GA_ID, warning: `NEXT_PUBLIC_GA_ID is not a GA4 measurement ID (expected like G-XXXXXXXXXX), so ${DEFAULT_GA_ID} is used instead. Fix or remove the variable in Vercel and redeploy.` };
}
