"use client";
import { useEffect } from "react";

/** Registers /sw.js in production. `updateViaCache: "none"` makes the browser re-check the worker file on every visit, so a new version is never stuck behind HTTP caching. */
export default function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const register = () => navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch((e) => console.warn("[GeoNaija] service worker registration failed", e instanceof Error ? e.message : e));
    if (document.readyState === "complete") register(); else window.addEventListener("load", register, { once: true });
  }, []);
  return null;
}
