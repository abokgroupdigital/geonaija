import { ArrowRight, Brain, MessageSquareText, Search, Telescope } from "lucide-react";

const STEPS = [
  { icon: MessageSquareText, title: "Ask anything", text: "Type your question in natural language." },
  { icon: Brain, title: "SI understands", text: "It analyses your question and gathers relevant information." },
  { icon: Search, title: "Get clear answers", text: "Structured answers that separate GeoNaija data from general knowledge." },
  { icon: Telescope, title: "Explore more", text: "Dive deeper with related topics and tools." },
];

export default function HowItHelps() {
  return (
    <section aria-labelledby="how-h" className="rounded-2xl border border-si-line bg-si-surface p-4">
      <h2 id="how-h" className="mb-3 font-editorial text-lg font-semibold text-si-ink">How GeoNaija SI helps you</h2>
      <ol className="grid gap-3 sm:grid-cols-2 xl:flex xl:items-start xl:gap-2">
        {STEPS.map((s, i) => (
          <li key={s.title} className="flex flex-1 items-start gap-3 xl:items-center">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-si-soft text-si-emerald"><s.icon size={18} aria-hidden /></span>
            <span className="min-w-0 text-xs leading-5 text-si-muted"><span className="block text-[13px] font-semibold text-si-ink">{s.title}</span>{s.text}</span>
            {i < STEPS.length - 1 && <ArrowRight size={14} aria-hidden className="mt-3 hidden shrink-0 text-si-muted/60 xl:block" />}
          </li>
        ))}
      </ol>
    </section>
  );
}
