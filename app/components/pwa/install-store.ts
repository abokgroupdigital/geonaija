"use client";
/**
 * Browser side of the install flow: one module-level store (so the `beforeinstallprompt` event is captured as early as
 * the bundle runs, even before React mounts) read through useSyncExternalStore.
 */
import { useSyncExternalStore } from "react";
import { detectPlatform, parseDismissal, type DismissKind, type Dismissal, type InstallPlatform } from "@/lib/pwa/install";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export interface InstallState {
  ready: boolean; // false on the server and until the browser has been inspected
  platform: InstallPlatform;
  hasDeferredPrompt: boolean;
  standalone: boolean;
  installed: boolean;
  dismissal: Dismissal | null;
  /** Bumped by "Install GeoNaija" buttons elsewhere on the site to open the card on demand. */
  openRequest: number;
  /** Result of the last native prompt this session. */
  lastOutcome: "accepted" | "dismissed" | null;
}

const KEY_DISMISSED = "geonaija:pwa:dismissed";
const KEY_INSTALLED = "geonaija:pwa:installed";
const SERVER: InstallState = { ready: false, platform: "other", hasDeferredPrompt: false, standalone: false, installed: false, dismissal: null, openRequest: 0, lastOutcome: null };

let state: InstallState = SERVER;
let deferred: BeforeInstallPromptEvent | null = null;
let started = false;
const listeners = new Set<() => void>();

const read = (k: string) => { try { return window.localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { window.localStorage.setItem(k, v); } catch { /* private mode: the card may reappear next visit */ } };
const remove = (k: string) => { try { window.localStorage.removeItem(k); } catch { /* ignore */ } };

function set(patch: Partial<InstallState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function isStandalone(): boolean {
  const mq = ["standalone", "minimal-ui", "fullscreen"].some((m) => window.matchMedia?.(`(display-mode: ${m})`).matches);
  return mq || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  const standalone = isStandalone();
  if (standalone) write(KEY_INSTALLED, "1"); // we have seen it running as an app: installation is confirmed
  set({
    ready: true,
    platform: detectPlatform(navigator.userAgent, navigator.platform, navigator.maxTouchPoints, "onbeforeinstallprompt" in window),
    standalone,
    installed: standalone || read(KEY_INSTALLED) === "1",
    dismissal: parseDismissal(read(KEY_DISMISSED)),
  });
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault(); // we show our own branded invitation instead of the browser's mini-infobar
    deferred = e as BeforeInstallPromptEvent;
    // Chromium only fires this when the app is NOT installed, so an old "installed" flag (app since removed) is stale.
    if (!state.standalone) { remove(KEY_INSTALLED); set({ hasDeferredPrompt: true, installed: false }); } else set({ hasDeferredPrompt: true });
  });
  window.addEventListener("appinstalled", () => {
    deferred = null; write(KEY_INSTALLED, "1");
    set({ hasDeferredPrompt: false, installed: true });
  });
  window.matchMedia?.("(display-mode: standalone)").addEventListener?.("change", (e) => { if (e.matches) { write(KEY_INSTALLED, "1"); set({ standalone: true, installed: true }); } });
}
if (typeof window !== "undefined") start();

export function useInstallState(): InstallState {
  return useSyncExternalStore(
    (cb) => { start(); listeners.add(cb); return () => { listeners.delete(cb); }; },
    () => state,
    () => SERVER,
  );
}

export function recordDismissal(kind: DismissKind) {
  const d: Dismissal = { at: Date.now(), kind };
  write(KEY_DISMISSED, JSON.stringify(d));
  set({ dismissal: d });
}

/** Opens the install card on demand (footer / SI header buttons). Ignores the cooldown: the person asked. */
export function requestInstallCard() { set({ openRequest: state.openRequest + 1 }); }

/** Shows the browser's native install dialog. Installation is only reported once the browser fires `appinstalled`. */
export async function promptInstall(): Promise<"accepted" | "dismissed" | "unavailable"> {
  const ev = deferred;
  if (!ev) return "unavailable";
  deferred = null; // a deferred prompt can be used once
  set({ hasDeferredPrompt: false });
  try {
    await ev.prompt();
    const { outcome } = await ev.userChoice;
    set({ lastOutcome: outcome });
    recordDismissal(outcome === "accepted" ? "accepted" : "native-dismissed");
    return outcome;
  } catch {
    return "unavailable";
  }
}
