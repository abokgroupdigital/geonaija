import type { PlaceCard } from "@/lib/state-profile";
import Photo, { PhotoCredit } from "./Photo";
import { Section, cardCls } from "./Section";

const Cap = () => <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m2 9 10-5 10 5-10 5L2 9Zm5 3v4c0 1.5 2.5 3 5 3s5-1.5 5-3v-4" /></svg>;

export default function Education({ items }: { items: PlaceCard[] }) {
  if (items.length === 0) return null;
  return (
    <Section id="education" title="Education">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((c) => (
          <li key={c.id} className={`${cardCls} !p-0 overflow-hidden`}>
            <Photo photo={c.photo} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="!rounded-none" fallback={<Cap />} />
            <div className="p-4">
              <h3 className="font-display text-base font-bold text-ink">{c.name}</h3>
              {c.location && <p className="text-xs text-muted">{c.location}</p>}
              {c.facts.length > 0 && <p className="mt-1 text-xs font-medium text-primary-dark">{c.facts.join(" · ")}</p>}
              {c.description && <p className="mt-1.5 line-clamp-3 text-sm text-body">{c.description}</p>}
              {c.website && <a href={c.website} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">Official website ↗</a>}
              <PhotoCredit photo={c.photo} className="mt-1" />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
