"use client";

import { Download } from "lucide-react";
import { canOfferInstall } from "@/lib/pwa/install";
import { requestInstallCard, useInstallState } from "./install-store";

/** "Install GeoNaija" entry point for the footer and the SI header. Renders nothing when installing is not possible or already done. */
export default function InstallButton({ className = "", label = "Install GeoNaija", iconOnly = false }: { className?: string; label?: string; iconOnly?: boolean }) {
  const s = useInstallState();
  if (!s.ready || canOfferInstall({ platform: s.platform, hasDeferredPrompt: s.hasDeferredPrompt, installed: s.installed, standalone: s.standalone }) === null) return null;
  return (
    <button type="button" onClick={requestInstallCard} aria-label={iconOnly ? label : undefined} className={className}>
      <Download size={iconOnly ? 18 : 14} aria-hidden />{!iconOnly && <span>{label}</span>}
    </button>
  );
}
