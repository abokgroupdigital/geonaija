import type { ProfileModel } from "@/lib/state-profile";
import Photo, { PhotoCredit } from "./Photo";
import { Building, Section, cardCls } from "./Section";

/** Official contact details exactly as recorded: nothing is ever filled in or guessed. */
export default function GovernmentContact({ c, name }: { c: ProfileModel["contact"]; name: string }) {
  const rows = [
    c.address && ["Address", c.address],
    c.phone && ["Telephone", c.phone],
    c.email && ["Email", c.email],
  ].filter((r): r is string[] => !!r);
  if (rows.length === 0 && !c.website && !c.housePhoto) return null;
  return (
    <Section id="contact" title="Government contact">
      <div className={cardCls}>
        <p className="text-sm font-semibold text-ink">{name} Government</p>
        <dl className="mt-2 grid gap-2 text-sm sm:grid-cols-2">
          {rows.map(([k, v]) => <div key={k}><dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">{k}</dt><dd className="text-body">{k === "Email" ? <a className="text-primary underline" href={`mailto:${v}`}>{v}</a> : v}</dd></div>)}
          {c.website && <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-muted">Official website</dt><dd><a href={c.website} target="_blank" rel="noopener noreferrer" className="text-primary underline">{c.website.replace(/^https?:\/\//, "")} ↗</a></dd></div>}
        </dl>
        {c.housePhoto && (
          <figure className="mt-4 max-w-xl">
            <Photo photo={c.housePhoto} ratio="wide" sizes="(max-width: 640px) 100vw, 576px" fallback={<Building />} />
            <figcaption className="mt-1.5 text-xs text-body">{c.houseLabel}<PhotoCredit photo={c.housePhoto} className="mt-0.5" /></figcaption>
          </figure>
        )}
      </div>
    </Section>
  );
}
