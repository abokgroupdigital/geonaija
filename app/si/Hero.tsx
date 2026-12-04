"use client";

import type { ReactNode } from "react";
import type { ActivityId } from "@/lib/si/activities";
import { HERO_CHIPS, type Suggestion } from "@/lib/si/prompts";
import { GraduationCap, MapPin, Microscope, Plane, Sparkles, University, type LucideIcon } from "lucide-react";
import type { Env, EnvId } from "./environments";

const COPY: Record<EnvId | "general", { lead: string; word: string; support: string }> = {
  general: { lead: "Your Intelligent Gateway to", word: "Nigeria", support: "Ask anything. Discover everything. Build the future." },
  learn: { lead: "Your personal tutor for", word: "Learning", support: "Explanations, summaries and practice, pitched at your level." },
  research: { lead: "Careful, structured", word: "Research", support: "Answers that separate database facts from general knowledge." },
  explore: { lead: "Discover", word: "Nigeria", support: "States, resources, institutions and geography in one place." },
  trip: { lead: "Plan your next", word: "Journey", support: "Itineraries and budgets across Nigeria, with honest estimates." },
  create: { lead: "Turn ideas into", word: "Documents", support: "Outlines, reports and presentations, with rehearsal." },
};
const CHIP_ICON: Record<string, LucideIcon> = { "Explore Lagos State": MapPin, "Best Universities": University, "Oil & Gas in Nigeria": Microscope, "Plan a Trip": Plane };

/**
 * The hero. Background: the real state boundaries of Nigeria (public/brand/nigeria-outline-light.svg, built from the
 * project's GeoJSON), a 2° graticule with coordinates, and gold markers on seven real cities, over deep forest green.
 * `compact` is the slim banner shown above a running conversation.
 */
export default function Hero({ env, activity, compact, composer, onChip, onMode }: {
  env: Env | null; activity: ActivityId; compact: boolean; composer: ReactNode; onChip: (s: Suggestion) => void; onMode: (a: ActivityId) => void;
}) {
  const c = COPY[env?.id ?? "general"];
  const Icon = env?.icon ?? Sparkles;
  return (
    <section aria-label="GeoNaija SI" className={`si-hero-bg relative isolate overflow-hidden rounded-2xl text-white shadow-[0_10px_30px_rgba(10,42,28,0.25)] ${compact ? "px-5 py-4" : "px-5 py-8 sm:px-9 sm:py-10"}`}>
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 -z-10 w-full opacity-40 sm:w-[58%] sm:opacity-100 [mask-image:linear-gradient(to_right,transparent,#000_28%)]"
        style={{ backgroundImage: "url('/brand/nigeria-outline-gold.svg')", backgroundRepeat: "no-repeat", backgroundPosition: "right center", backgroundSize: "contain" }} />
      {compact ? (
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-si-gold"><Icon size={18} aria-hidden /></span>
          <p className="font-editorial text-lg leading-tight sm:text-xl">{c.lead} <span className="text-si-gold">{c.word}</span></p>
        </div>
      ) : (
        <div className="max-w-[34rem] sm:max-w-[64%]">
          <p className="font-editorial text-xl text-white sm:text-[1.7rem]">{c.lead}</p>
          <h2 className="font-editorial text-6xl font-semibold leading-none text-si-gold sm:text-[5.5rem]">{c.word}</h2>
          <p className="mt-4 text-sm text-white/85 sm:text-base">{c.support}</p>
          {env && env.modes.length > 0 && (
            <div role="group" aria-label={`${env.label} mode`} className="mt-4 inline-flex rounded-full border border-white/20 bg-black/20 p-1 text-sm">
              {env.modes.map((m) => <button key={m.activity} type="button" aria-pressed={activity === m.activity} onClick={() => onMode(m.activity)} className={`rounded-full px-3.5 py-1.5 transition ${activity === m.activity ? "bg-si-gold font-semibold text-si-forest" : "text-white/80 hover:text-white"}`}>{m.label}</button>)}
            </div>
          )}
          <div className="mt-6 w-full max-w-[34rem] sm:w-[122%] sm:max-w-none">{composer}</div>
          {!env && (
            <ul className="mt-4 flex flex-wrap gap-1.5 sm:w-[135%] sm:max-w-none" aria-label="Suggested questions">
              {HERO_CHIPS.map((s) => { const I = CHIP_ICON[s.label] ?? GraduationCap; return (
                <li key={s.label}><button type="button" onClick={() => onChip(s)} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-black/25 px-3 py-1.5 text-[13px] text-white/90 backdrop-blur-sm transition hover:border-si-gold/70 hover:text-white"><I size={14} className="text-si-gold" aria-hidden />{s.label}</button></li>
              ); })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
