import type { ProfileModel } from "@/lib/state-profile";
import { cardCls } from "./Section";

export default function QuickFacts({ facts }: { facts: (ProfileModel["facts"][number] & { note?: string })[] }) {
  return (
    <aside aria-label="Quick facts" className={cardCls}>
      <h2 className="font-display text-base font-bold uppercase tracking-wide text-primary-dark">Quick facts</h2>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-5">
        {facts.map((f) => (
          <div key={f.label}>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-muted">{f.label}</dt>
            <dd className="mt-0.5 font-display text-lg font-bold text-ink">{f.value}</dd>
            {f.note && <dd className="mt-0.5 text-[11px] leading-snug text-muted">{f.note}</dd>}
          </div>
        ))}
      </dl>
    </aside>
  );
}
