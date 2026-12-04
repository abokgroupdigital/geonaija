import type { PlaceCard } from "@/lib/state-profile";
import Photo, { PhotoCredit } from "./Photo";
import { Section } from "./Section";

/** A row of up to five real photographs. Hidden entirely when fewer than two approved photos exist (no filler). */
export default function DiscoverStrip({ name, items }: { name: string; items: PlaceCard[] }) {
  if (items.length < 2) return null;
  return (
    <Section id="discover" title={`Discover ${name}`}>
      <ul className="-mx-5 flex snap-x gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:overflow-visible sm:px-0 lg:grid-cols-5">
        {items.map((c) => (
          <li key={c.id} className="w-56 shrink-0 snap-start sm:w-auto">
            <Photo photo={c.photo} sizes="(max-width: 640px) 224px, (max-width: 1024px) 33vw, 20vw" fallback={null} />
            <p className="mt-2 text-center text-xs font-semibold leading-snug text-ink">{c.name}</p>
            <PhotoCredit photo={c.photo} className="text-center" />
          </li>
        ))}
      </ul>
    </Section>
  );
}
