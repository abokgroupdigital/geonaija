import { Section, cardCls } from "./Section";
import type { RefItem } from "@/lib/state-geography";

const fmt = (d: string | Date) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function References({ items }: { items: RefItem[] }) {
  if (items.length === 0) return null;
  return (
    <Section id="sources" title="References and sources">
      <ol className={`${cardCls} list-decimal space-y-2 pl-9 text-sm text-body`}>
        {items.map((r) => (
          <li key={r.label}>
            {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="font-medium text-primary hover:underline">{r.label}</a> : <span className="font-medium text-ink">{r.label}</span>}
            {r.publisher && <span className="text-muted"> · {r.publisher}</span>}
            {r.accessedOn && <span className="text-muted"> · accessed {fmt(r.accessedOn)}</span>}
          </li>
        ))}
      </ol>
    </Section>
  );
}
