"use client";

import { useRef, useState } from "react";
import type { PlaceCard } from "@/lib/state-profile";
import Photo, { PhotoCredit } from "./Photo";
import { Section, Mountain, MapPin } from "./Section";

/** Image-based gallery. Selecting a card opens a larger view with the full description (native <dialog>: Esc closes, focus is trapped). */
export default function TourismGallery({ intro, items, title = "Tourism & culture" }: { intro: string | null; items: PlaceCard[]; title?: string }) {
  const [active, setActive] = useState<PlaceCard | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  if (items.length === 0 && !intro) return null;
  const open = (c: PlaceCard) => { setActive(c); requestAnimationFrame(() => ref.current?.showModal()); };
  return (
    <Section id="tourism" title={title} intro={intro}>
      {items.length > 0 && (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((c) => (
            <li key={c.id} className="flex">
              <button type="button" onClick={() => open(c)} className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border bg-white text-left shadow-sm transition hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary" aria-label={`View details: ${c.name}`}>
                <Photo photo={c.photo} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="!rounded-none" fallback={<Mountain />} />
                <div className="flex flex-1 flex-col p-4">
                  <h3 className="font-display text-base font-bold text-ink">{c.name}</h3>
                  {c.location && <p className="mt-0.5 flex items-center gap-1 text-xs text-muted"><MapPin />{c.location}</p>}
                  {c.description && <p className="mt-1.5 line-clamp-2 text-sm text-body">{c.description}</p>}
                  <PhotoCredit photo={c.photo} plain className="mt-auto pt-2" />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
      <dialog ref={ref} onClose={() => setActive(null)} onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }} aria-label={active?.name} className="m-auto w-[min(92vw,640px)] rounded-2xl p-0 backdrop:bg-black/60">
        {active && (
          <div>
            <Photo photo={active.photo} ratio="wide" sizes="640px" className="!rounded-none" fallback={<Mountain />} />
            <div className="space-y-2 p-5">
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-xl font-bold text-ink">{active.name}</h3>
                <button type="button" onClick={() => ref.current?.close()} className="rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-ink hover:bg-border-soft">Close</button>
              </div>
              {active.location && <p className="flex items-center gap-1 text-sm text-muted"><MapPin />{active.location}</p>}
              {active.description ? <p className="text-sm leading-relaxed text-body">{active.description}</p> : <p className="text-sm text-muted">A full description will be added soon.</p>}
              {active.facts.length > 0 && <p className="text-xs text-muted">{active.facts.join(" · ")}</p>}
              <PhotoCredit photo={active.photo} />
            </div>
          </div>
        )}
      </dialog>
    </Section>
  );
}
