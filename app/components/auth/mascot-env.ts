"use client";

import { useSyncExternalStore } from "react";
import { chooseMascotRenderer, webglAvailable, type MascotRenderer } from "@/lib/auth-focus";

/**
 * Browser facts the mascot depends on, read with useSyncExternalStore so the server and the first client render agree ("pending")
 * and the real answer arrives right after hydration. No setState-in-effect, no hydration mismatch.
 */
type Nav = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

let cachedRenderer: MascotRenderer | null = null;
const noopSubscribe = () => () => {};

function detectRenderer(): MascotRenderer {
  if (cachedRenderer) return cachedRenderer;
  const n = navigator as Nav;
  cachedRenderer = chooseMascotRenderer({ webgl: webglAvailable(), cores: n.hardwareConcurrency, memoryGb: n.deviceMemory, saveData: n.connection?.saveData === true });
  return cachedRenderer;
}

/** "pending" on the server and during hydration, then "3d" or "lite". */
export function useMascotRenderer(): MascotRenderer | "pending" {
  return useSyncExternalStore<MascotRenderer | "pending">(noopSubscribe, detectRenderer, () => "pending");
}

const QUERY = "(prefers-reduced-motion: reduce)";

export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(QUERY); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(QUERY).matches,
    () => false,
  );
}
