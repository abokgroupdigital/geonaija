"use client";

import { useRef } from "react";
import { BookOpen, Building2, ChevronRight, Gem, Plane, Sigma, Sparkles, type LucideIcon } from "lucide-react";
import type { Suggestion } from "@/lib/si/prompts";

export const TRY_ASKING: (Suggestion & { icon: LucideIcon })[] = [
  { label: "Teach me Nigerian History", activity: "learn", prompt: "Teach me Nigerian history: the key periods from pre-colonial kingdoms to independence and the present, in clear steps.", icon: BookOpen },
  { label: "Explain quadratic equations", activity: "learn", prompt: "Teach me how to solve quadratic equations, with a worked example.", icon: Sigma },
  { label: "Find universities in Nigeria", activity: "explore", prompt: "Find universities in Nigeria. Group them by state and say whether each is federal, state or private.", icon: Building2 },
  { label: "Show me mineral resources in Nigeria", activity: "research", prompt: "Explain Nigeria's major mineral resources, their locations and economic importance.", icon: Gem },
  { label: "Plan a 3-day trip to Obudu Mountain", activity: "trip", prompt: "Plan a 3-day trip to Obudu Mountain Resort in Cross River State.", icon: Plane },
];

/** A horizontally scrolling row of starter questions. Clicking one opens a NEW conversation in the right tool and sends it. */
export default function TrySuggestions({ onPick }: { onPick: (s: Suggestion) => void }) {
  const row = useRef<HTMLUListElement>(null);
  return (
    <section aria-labelledby="try-h" className="rounded-2xl border border-si-line bg-si-surface p-4">
      <h2 id="try-h" className="mb-3 flex items-center gap-2 font-editorial text-lg font-semibold text-si-ink"><Sparkles size={16} className="text-si-emerald" aria-hidden />Try asking GeoNaija SI</h2>
      <div className="relative">
        <ul ref={row} className="si-scroll-x flex snap-x gap-2.5 overflow-x-auto pb-1 pr-10">
          {TRY_ASKING.map(({ icon: Icon, ...s }) => (
            <li key={s.label} className="snap-start">
              <button type="button" onClick={() => onPick(s)} className="flex h-full w-[11.75rem] items-center gap-2 rounded-xl border border-si-line bg-si-bg px-2.5 py-3 text-left text-[13px] font-medium leading-snug text-si-ink transition hover:-translate-y-0.5 hover:border-si-emerald/60 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-si-emerald">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-si-soft text-si-emerald"><Icon size={16} aria-hidden /></span>
                <span>{s.label}</span>
              </button>
            </li>
          ))}
        </ul>
        <button type="button" aria-label="Show more suggestions" onClick={() => row.current?.scrollBy({ left: 220, behavior: "smooth" })} className="absolute right-0 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full border border-si-line bg-si-surface text-si-body shadow-sm hover:bg-si-soft"><ChevronRight size={16} aria-hidden /></button>
      </div>
    </section>
  );
}
