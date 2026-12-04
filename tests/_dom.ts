/** Shared jsdom setup for component tests. Import this BEFORE any component or store module. */
import { JSDOM } from "jsdom";

export interface DomOptions { ua: string; platform?: string; touchPoints?: number; standalone?: boolean; installPromptApi?: boolean; storage?: Record<string, string>; navigatorStandalone?: boolean }

export function setupDom(o: DomOptions) {
  const dom = new JSDOM("<!doctype html><html><body><div id=root></div></body></html>", { url: "https://geonaija.test/", pretendToBeVisual: true });
  const w = dom.window as unknown as Window & typeof globalThis & Record<string, unknown>;
  for (const [k, v] of Object.entries(o.storage ?? {})) w.localStorage.setItem(k, v);
  const mm = (q: string) => ({ matches: Boolean(o.standalone) && /standalone/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
  Object.defineProperty(w, "matchMedia", { value: mm, configurable: true });
  if (o.installPromptApi) (w as Record<string, unknown>).onbeforeinstallprompt = null;
  const nav = { userAgent: o.ua, platform: o.platform ?? "", maxTouchPoints: o.touchPoints ?? 0, ...(o.navigatorStandalone !== undefined ? { standalone: o.navigatorStandalone } : {}) };
  Object.defineProperty(w, "navigator", { value: nav, configurable: true });
  // Late-bound timers so node:test's mock clock controls the component's window.setTimeout.
  w.setTimeout = ((fn: () => void, ms?: number) => globalThis.setTimeout(fn, ms)) as typeof w.setTimeout;
  w.clearTimeout = ((id: number) => globalThis.clearTimeout(id)) as typeof w.clearTimeout;
  const g = globalThis as Record<string, unknown>;
  for (const k of ["window", "document", "localStorage", "Event", "KeyboardEvent", "MouseEvent", "HTMLElement", "Node", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame"]) {
    Object.defineProperty(g, k, { value: k === "window" ? w : k === "document" ? w.document : (w as Record<string, unknown>)[k], configurable: true, writable: true });
  }
  Object.defineProperty(g, "navigator", { value: nav, configurable: true });
  g.IS_REACT_ACT_ENVIRONMENT = true;
  return w;
}

/** A Chromium-style beforeinstallprompt event whose native dialog resolves to `outcome`. */
export function installEvent(w: Window, outcome: "accepted" | "dismissed") {
  const e = new (w as unknown as { Event: typeof Event }).Event("beforeinstallprompt", { cancelable: true }) as Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string; platform: string }>; calls: number };
  e.calls = 0;
  e.prompt = async () => { e.calls++; };
  e.userChoice = Promise.resolve({ outcome, platform: "web" });
  return e;
}
