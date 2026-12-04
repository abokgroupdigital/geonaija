/**
 * Pure install-invitation rules (no browser globals), so they can be unit-tested.
 * The browser wiring lives in app/components/pwa/install-store.ts.
 */
export type InstallPlatform = "chromium" | "ios" | "other";
export type DismissKind = "later" | "native-dismissed" | "accepted";

export const DAY_MS = 86_400_000;
/** How long the invitation stays away after each outcome. */
export const COOLDOWN_MS: Record<DismissKind, number> = {
  later: 14 * DAY_MS, // "Maybe Later"
  "native-dismissed": 30 * DAY_MS, // closed the browser's own install dialog
  accepted: 30 * DAY_MS, // accepted but `appinstalled` never confirmed it
};
/** The card appears only after the visitor has been on the page this long (and has interacted with it). */
export const ENGAGEMENT_DELAY_MS = 20_000;

/** Pages where the card never appears on its own (it would cover a composer or a form). The Install option stays available. */
const QUIET_PREFIXES = ["/si", "/admin", "/sign-in", "/sign-up", "/offline"];
export const isQuietPath = (pathname: string) => QUIET_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

export function detectPlatform(ua: string, platform = "", maxTouchPoints = 0, hasInstallPromptApi = false): InstallPlatform {
  // iPadOS 13+ reports itself as a Mac: tell it apart by touch support.
  const ios = /iphone|ipad|ipod/i.test(ua) || (platform === "MacIntel" && maxTouchPoints > 1);
  if (ios) return "ios";
  return hasInstallPromptApi ? "chromium" : "other";
}

export interface InstallFacts {
  platform: InstallPlatform;
  /** The browser handed us a `beforeinstallprompt` event we are holding (Chromium only; it never fires for an installed app). */
  hasDeferredPrompt: boolean;
  /** `appinstalled` fired, or the page is running as an installed app. */
  installed: boolean;
  /** Running inside the installed app window (display-mode: standalone / navigator.standalone). */
  standalone: boolean;
}

/** Can we offer installation at all on this browser right now? iOS has no event, only manual steps. */
export function canOfferInstall(f: InstallFacts): "native" | "manual" | null {
  if (f.installed || f.standalone) return null;
  if (f.hasDeferredPrompt) return "native";
  if (f.platform === "ios") return "manual";
  return null; // e.g. desktop Firefox: do not show something that cannot work
}

export interface Dismissal { at: number; kind: DismissKind }

export function inCooldown(d: Dismissal | null, now: number): boolean {
  if (!d || !(d.kind in COOLDOWN_MS) || !Number.isFinite(d.at)) return false;
  if (d.at > now) return false; // clock moved backwards: do not suppress forever
  return now - d.at < COOLDOWN_MS[d.kind];
}

export function parseDismissal(raw: string | null): Dismissal | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Dismissal>;
    if (typeof v.at === "number" && typeof v.kind === "string" && v.kind in COOLDOWN_MS) return { at: v.at, kind: v.kind as DismissKind };
  } catch { /* corrupt value: treat as never dismissed */ }
  return null;
}

/** Should the card appear on its own (not counting the delay/interaction gate, which the component handles)? */
export function shouldAutoInvite(f: InstallFacts, d: Dismissal | null, now: number, pathname: string): boolean {
  return canOfferInstall(f) !== null && !inCooldown(d, now) && !isQuietPath(pathname);
}
