import type { ProfileModel } from "@/lib/state-profile";
import Photo, { PhotoCredit } from "./Photo";
import { Section, Mountain } from "./Section";

export default function ResourceCards({ items }: { items: ProfileModel["resources"] }) {
  if (items.length === 0) return null;
  return (
    <Section id="resources" title="Natural resources">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((r) => (
          <li key={r.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
            <Photo photo={r.photo} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="!rounded-none" fallback={<Mountain />} />
            <div className="flex flex-1 flex-col p-4">
              <span className="w-fit rounded-full bg-mint px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-dark">{r.kind}</span>
              <h3 className="mt-1.5 font-display text-base font-bold text-ink">{r.name}</h3>
              {r.description && <p className="mt-1 line-clamp-4 text-sm text-body">{r.description}</p>}
              {r.location && <p className="mt-2 text-xs text-muted"><span className="font-semibold">Where:</span> {r.location}</p>}
              <PhotoCredit photo={r.photo} className="mt-auto pt-2" />
            </div>
          </li>
        ))}
      </ul>
    </Section>
  );
}
