"use client";

import { useEffect } from "react";

/** Counts an ambassador referral once per browser session when a ?ref= cookie is present. */
export default function ReferralTracker() {
  useEffect(() => {
    try {
      const code = document.cookie.split("; ").find((c) => c.startsWith("geonaija_ref="))?.split("=")[1];
      if (!code || sessionStorage.getItem("geonaija_ref_sent") === code) return;
      sessionStorage.setItem("geonaija_ref_sent", code);
      fetch("/api/referral", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ambassadorCode: code, targetPath: location.pathname }) }).catch(() => {});
    } catch {
      /* storage unavailable — ignore */
    }
  }, []);
  return null;
}
