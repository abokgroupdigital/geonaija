import { Section, cardCls } from "./Section";
import type { FaqItem } from "@/lib/state-geography";

/** Questions and answers, always visible (nothing collapsed), so what a reader sees is exactly what the FAQPage data describes. */
export default function Faq({ displayName, items }: { displayName: string; items: FaqItem[] }) {
  if (items.length === 0) return null;
  return (
    <Section id="faq" title={`Frequently asked questions about ${displayName}`}>
      <div className={`${cardCls} divide-y divide-border !py-2`}>
        {items.map((f) => (
          <div key={f.question} className="py-4">
            <h3 className="font-display text-base font-bold text-ink">{f.question}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-body">{f.answer}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}
