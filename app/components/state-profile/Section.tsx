import type { ReactNode } from "react";

export function Section({ id, title, intro, children }: { id: string; title: string; intro?: string | null; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-4">
      <h2 id={`${id}-h`} className="font-display text-base font-bold uppercase tracking-wide text-primary-dark">{title}</h2>
      {intro && <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-body">{intro}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

export const cardCls = "rounded-2xl border border-border bg-white p-5 shadow-sm";
export const MapPin = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></svg>
);
export const Mountain = () => (
  <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="m3 19 6-10 4 6 2-3 6 7H3Z" /></svg>
);
export const User = () => (
  <svg viewBox="0 0 24 24" width="56" height="56" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
);
export const Building = () => (
  <svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M3 21h18M5 21V10m14 11V10M9 21v-7m6 7v-7M2 10l10-6 10 6H2Z" /></svg>
);
