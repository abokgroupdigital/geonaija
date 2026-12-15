import Link from "next/link";
import { cardCls } from "./Section";
import { neighbourName } from "@/lib/state-geography";

/** Major towns: places people actually name, which can be larger than (or different from) an LGA's administrative seat. */
export function MajorTowns({ displayName, towns }: { displayName: string; towns: string[] }) {
  if (towns.length === 0) return null;
  return (
    <section id="towns" aria-labelledby="towns-h" className={`${cardCls} scroll-mt-4`}>
      <h2 id="towns-h" className="font-display text-base font-bold uppercase tracking-wide text-primary-dark">Major towns</h2>
      <p className="mt-1.5 text-sm text-body">Principal towns in {displayName}. A town is not necessarily an LGA headquarters.</p>
      <ul className="mt-3 flex flex-wrap gap-2">{towns.map((t) => <li key={t} className="rounded-full border border-border bg-mint px-3 py-1 text-sm font-medium text-ink">{t}</li>)}</ul>
    </section>
  );
}

/** Neighbouring states link to their own profiles, which all exist. */
export function Neighbours({ displayName, names }: { displayName: string; names: string[] }) {
  if (names.length === 0) return null;
  return (
    <section id="neighbours" aria-labelledby="neighbours-h" className={`${cardCls} scroll-mt-4`}>
      <h2 id="neighbours-h" className="font-display text-base font-bold uppercase tracking-wide text-primary-dark">Neighbouring states</h2>
      <p className="mt-1.5 text-sm text-body">States (and the FCT) that share a boundary with {displayName}.</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {names.map((n) => { const nm = neighbourName(n); return (
          <li key={nm}><Link href={`/states/${encodeURIComponent(nm)}`} className="inline-block rounded-full border border-border bg-white px-3 py-1 text-sm font-medium text-primary hover:bg-mint hover:underline">{nm}</Link></li>
        ); })}
      </ul>
    </section>
  );
}
