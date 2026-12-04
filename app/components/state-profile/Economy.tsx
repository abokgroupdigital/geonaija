import type { PlaceCard, ProfileModel } from "@/lib/state-profile";
import Photo, { PhotoCredit } from "./Photo";
import { Section, Mountain, cardCls } from "./Section";

interface Props {
  agriculture: string | null; crops: string[]; minerals: ProfileModel["resources"]; industries: PlaceCard[]; industryNames: string[];
  investment: string | null; sectors: string[]; infrastructureText: string | null; infrastructure: ProfileModel["infrastructure"];
}

const Chips = ({ items }: { items: string[] }) => (
  <ul className="mt-2 flex flex-wrap gap-1.5">{items.map((i) => <li key={i} className="rounded-full bg-mint px-2.5 py-0.5 text-xs font-medium text-primary-dark">{i}</li>)}</ul>
);

/** Agriculture, solid minerals, industries, investment, transport and infrastructure: only blocks with data are drawn. */
export default function Economy(p: Props) {
  const minerals = p.minerals.filter((m) => m.kind === "Mineral");
  const any = p.agriculture || p.crops.length || minerals.length || p.industries.length || p.industryNames.length || p.investment || p.sectors.length || p.infrastructureText || p.infrastructure.length;
  if (!any) return null;
  return (
    <Section id="economy" title="Agriculture & economy">
      <div className="grid gap-4 md:grid-cols-2">
        {(p.agriculture || p.crops.length > 0) && (
          <div className={cardCls}><h3 className="font-display font-bold text-ink">Agriculture</h3>{p.agriculture && <p className="mt-1 text-sm text-body">{p.agriculture}</p>}{p.crops.length > 0 && <><p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted">Major crops</p><Chips items={p.crops} /></>}</div>
        )}
        {minerals.length > 0 && (
          <div className={cardCls}><h3 className="font-display font-bold text-ink">Solid minerals &amp; energy</h3><Chips items={minerals.map((m) => m.name)} /><p className="mt-2 text-xs text-muted">Details are in the Natural resources section above.</p></div>
        )}
        {(p.investment || p.sectors.length > 0) && (
          <div className={cardCls}><h3 className="font-display font-bold text-ink">Investment opportunities</h3>{p.investment && <p className="mt-1 text-sm text-body">{p.investment}</p>}{p.sectors.length > 0 && <><p className="mt-3 text-[11px] font-semibold uppercase tracking-wide text-muted">Key sectors</p><Chips items={p.sectors} /></>}</div>
        )}
        {(p.infrastructureText || p.infrastructure.length > 0) && (
          <div className={cardCls}><h3 className="font-display font-bold text-ink">Transport &amp; infrastructure</h3>{p.infrastructureText && <p className="mt-1 text-sm text-body">{p.infrastructureText}</p>}
            {p.infrastructure.map((g) => (<div key={g.title} className="mt-3"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{g.title}</p><ul className="mt-1 list-disc space-y-0.5 pl-4 text-sm text-body">{g.items.map((i) => <li key={i}>{i}</li>)}</ul></div>))}
          </div>
        )}
      </div>
      {p.industries.length > 0 && (
        <div className="mt-5">
          <h3 className="font-display font-bold text-ink">Industries &amp; landmark sites</h3>
          <ul className="mt-3 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {p.industries.map((c) => (
              <li key={c.id} className="overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
                <Photo photo={c.photo} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw" className="!rounded-none" fallback={<Mountain />} />
                <div className="p-4"><h4 className="font-display font-bold text-ink">{c.name}</h4>{c.location && <p className="text-xs text-muted">{c.location}</p>}{c.description && <p className="mt-1 line-clamp-3 text-sm text-body">{c.description}</p>}<PhotoCredit photo={c.photo} className="mt-1" /></div>
              </li>
            ))}
          </ul>
        </div>
      )}
      {p.industryNames.length > 0 && <div className="mt-4"><p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Industries</p><Chips items={p.industryNames} /></div>}
    </Section>
  );
}
