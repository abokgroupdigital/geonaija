"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Download, Share, SquarePlus, X } from "lucide-react";
import { canOfferInstall, ENGAGEMENT_DELAY_MS, shouldAutoInvite } from "@/lib/pwa/install";
import { promptInstall, recordDismissal, useInstallState } from "./install-store";

/**
 * Branded "Take GeoNaija Everywhere" card. It never blocks the page (not modal, no backdrop) and appears on its own only
 * after a short engagement delay plus a first interaction, never on the SI workspace/admin/sign-in pages, never to someone
 * who installed the app, and not again during the cooldown after "Maybe Later". Buttons elsewhere can open it on demand.
 */
export default function InstallPrompt() {
  const s = useInstallState();
  const pathname = usePathname() ?? "/";
  const [autoAt, setAutoAt] = useState<number | null>(null); // when the delay elapsed and the visitor had interacted
  const [closedAuto, setClosedAuto] = useState(false); // closed during this page view
  const [closedRequest, setClosedRequest] = useState(0); // the on-demand request the visitor last closed
  const [showSteps, setShowSteps] = useState(false);
  const [note, setNote] = useState("");
  const cardRef = useRef<HTMLDivElement>(null);

  const facts = { platform: s.platform, hasDeferredPrompt: s.hasDeferredPrompt, installed: s.installed, standalone: s.standalone };
  const mode = s.ready ? canOfferInstall(facts) : null;

  // Engagement gate: ENGAGEMENT_DELAY_MS on the page AND at least one real interaction.
  useEffect(() => {
    if (!s.ready) return;
    let timerDone = false, touched = false;
    const check = () => { if (timerDone && touched) setAutoAt(Date.now()); };
    const t = window.setTimeout(() => { timerDone = true; check(); }, ENGAGEMENT_DELAY_MS);
    const onTouch = () => { touched = true; check(); };
    const opts = { passive: true, once: true } as const;
    window.addEventListener("pointerdown", onTouch, opts);
    window.addEventListener("keydown", onTouch, opts);
    window.addEventListener("scroll", onTouch, opts);
    return () => { window.clearTimeout(t); window.removeEventListener("pointerdown", onTouch); window.removeEventListener("keydown", onTouch); window.removeEventListener("scroll", onTouch); };
  }, [s.ready]);

  // On-demand open (footer / SI header button): shows the card even during the cooldown.
  const forced = s.openRequest > closedRequest;
  const autoOk = autoAt !== null && shouldAutoInvite(facts, s.dismissal, autoAt, pathname);
  const visible = mode !== null && ((autoOk && !closedAuto) || forced);
  const steps = showSteps || (mode === "manual" && forced);

  const close = useCallback((kind: "later" | null) => {
    if (kind) recordDismissal(kind);
    setClosedAuto(true); setClosedRequest(s.openRequest); setShowSteps(false);
  }, [s.openRequest]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") close("later"); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, close]);

  async function install() {
    if (mode === "manual") { setShowSteps(true); return; }
    const outcome = await promptInstall();
    if (outcome === "accepted") { setNote("Almost there — your browser is adding GeoNaija to your device."); setTimeout(() => close(null), 2500); }
    else close(null); // the browser's own dialog was dismissed (recorded with a longer cooldown) or is unavailable
  }

  if (!visible) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:justify-end sm:px-5 sm:pb-5 max-md:bottom-16">
      <div ref={cardRef} role="dialog" aria-modal="false" aria-labelledby="pwa-title" aria-describedby="pwa-desc"
        className="pointer-events-auto relative w-full max-w-md overflow-hidden rounded-2xl border border-[#D4AF5A]/50 bg-[#F7F3EA] text-[#17241D] shadow-[0_18px_50px_rgba(10,42,28,0.35)]">
        <div className="h-1.5 bg-gradient-to-r from-[#0A5C36] via-[#2F9461] to-[#D4AF5A]" aria-hidden />
        <button type="button" onClick={() => close("later")} aria-label="Close install invitation" className="absolute right-2 top-3.5 flex h-10 w-10 items-center justify-center rounded-lg text-[#34423A] hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-[#0A5C36]"><X size={18} aria-hidden /></button>
        <div className="p-4 pr-12 sm:p-5 sm:pr-12">
          <div className="flex items-start gap-3">
            <Image src="/icon-192.png" alt="" width={48} height={48} className="h-12 w-12 shrink-0 rounded-xl border border-[#D4AF5A]/60" />
            <div className="min-w-0">
              <h2 id="pwa-title" className="text-lg font-bold leading-tight text-[#0A2A1C]">Take GeoNaija Everywhere</h2>
              <p id="pwa-desc" className="mt-1 text-sm leading-5 text-[#34423A]">Install GeoNaija on your device for a faster, convenient experience. Explore Nigeria, access geographic information and use GeoNaija SI directly from your home screen.</p>
            </div>
          </div>

          {steps && (
            <ol className="mt-3 space-y-2 rounded-xl bg-white/70 p-3 text-sm text-[#34423A]" aria-label="How to add GeoNaija to your Home Screen">
              <li className="flex items-center gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0A5C36] text-xs font-bold text-white">1</span>Open the <strong>Share</strong> menu <Share size={16} className="inline text-[#0A5C36]" aria-hidden /> (in Safari; other iPhone browsers have it in their menu).</li>
              <li className="flex items-center gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0A5C36] text-xs font-bold text-white">2</span>Select <strong>Add to Home Screen</strong> <SquarePlus size={16} className="inline text-[#0A5C36]" aria-hidden />.</li>
              <li className="flex items-center gap-2"><span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#0A5C36] text-xs font-bold text-white">3</span>Tap <strong>Add</strong> to confirm.</li>
            </ol>
          )}
          {note && <p role="status" className="mt-3 rounded-lg bg-[#EBF1E8] px-3 py-2 text-sm text-[#0A5C36]">{note}</p>}

          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => close("later")} className="min-h-11 rounded-xl border border-[#0A5C36]/30 px-4 py-2 text-sm font-semibold text-[#0A5C36] hover:bg-white/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0A5C36]">Maybe Later</button>
            {!(mode === "manual" && steps) && (
              <button type="button" onClick={() => void install()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[#0A5C36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#074028] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF5A]"><Download size={16} aria-hidden />Install GeoNaija</button>
            )}
            {mode === "manual" && steps && (
              <button type="button" onClick={() => close("later")} className="min-h-11 rounded-xl bg-[#0A5C36] px-4 py-2 text-sm font-semibold text-white hover:bg-[#074028] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#D4AF5A]">Got it</button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
