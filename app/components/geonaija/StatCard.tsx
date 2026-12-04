"use client";

import { useEffect, useRef } from "react";

interface StatCardProps {
  /** Numeric value to count up to. Ignored (rendered as-is) when `value` is not numeric, e.g. "∞". */
  value: number | string;
  label: string;
  suffix?: string;
  delay?: number;
}

/** Counts up once when scrolled into view. The final number is in the server HTML, so it is correct without JavaScript. */
function AnimatedNumber({ value, suffix }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const text = (n: number) => `${Math.round(n).toLocaleString()}${suffix ?? ""}`;

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const run = (now: number) => {
        const t = Math.min(1, (now - start) / 900);
        el.textContent = text(value * (1 - Math.pow(1 - t, 3)));
        if (t < 1) frame = requestAnimationFrame(run);
      };
      frame = requestAnimationFrame(run);
    }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(frame); };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `text` only closes over `suffix`
  }, [value, suffix]);

  return <span ref={ref}>{text(value)}</span>;
}

export default function StatCard({ value, label, suffix, delay = 0 }: StatCardProps) {
  const isNumeric = typeof value === "number";

  return (
    <div
      style={{ "--gn-delay": `${delay}s` } as React.CSSProperties}
      className="gn-reveal rounded-2xl border border-white/10 bg-white/5 px-5 py-4 text-center transition duration-300 hover:-translate-y-1 hover:bg-white/10 hover:shadow-xl hover:shadow-black/20 focus-within:ring-2 focus-within:ring-[#FACC15]"
    >
      <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
        {isNumeric ? <AnimatedNumber value={value as number} suffix={suffix} /> : <span>{value}</span>}
      </div>
      <div className="mt-1 text-xs sm:text-sm text-white/70">{label}</div>
    </div>
  );
}
