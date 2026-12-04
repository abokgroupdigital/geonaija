"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Mic, Sparkles, Search } from "lucide-react";
import StatCard from "./StatCard";

const NigeriaMap = dynamic(() => import("@/app/components/NigeriaMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-white/50">
      Loading map…
    </div>
  ),
});

export default function HeroSection({ resourceCount = null }: { resourceCount?: number | null }) {
  const [focused, setFocused] = useState(false);
  const [query, setQuery] = useState("");
  const router = useRouter();

  const stats: { value: number | string; label: string; suffix?: string }[] = [
    { value: 37, label: "States + FCT" },
    { value: 774, label: "Local Governments" },
    { value: 200, label: "Population", suffix: "M+" },
    { value: resourceCount ?? "…", label: "Resources Catalogued" },
  ];

  return (
    <section className="relative overflow-hidden bg-[#052E16]">
      {/* Ambient animated gradient backdrop */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          background:
            "radial-gradient(60% 50% at 20% 20%, rgba(22,163,74,0.35), transparent 60%), radial-gradient(50% 40% at 90% 10%, rgba(250,204,21,0.12), transparent 60%)",
        }}
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-2 lg:gap-8 lg:px-8 lg:pb-24 lg:pt-16">
        {/* Left column */}
        <div>
          <h1
            style={{ "--gn-delay": "0s" } as React.CSSProperties}
            className="gn-rise text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Discover Nigeria{" "}
            <span className="bg-linear-to-r from-[#FACC15] to-[#facc15cc] bg-clip-text text-transparent">
              Like Never Before
            </span>
          </h1>

          <p
            style={{ "--gn-delay": "0.1s" } as React.CSSProperties}
            className="gn-rise mt-5 text-lg font-medium text-white/90 sm:text-xl"
          >
            Explore all 36 States + FCT in one powerful platform.
          </p>

          <p
            style={{ "--gn-delay": "0.18s" } as React.CSSProperties}
            className="gn-rise mt-3 max-w-xl text-sm text-white/60 sm:text-base"
          >
            Capitals, governors, natural resources, population data, and more —
            searchable in seconds, built for Nigerians and the Nigeria-curious alike.
          </p>

          {/* Search bar */}
          <form
            style={{ "--gn-delay": "0.26s" } as React.CSSProperties}
            onSubmit={(e) => {
              e.preventDefault();
              const q = query.trim();
              router.push(q ? `/si?q=${encodeURIComponent(q)}` : "/si");
            }}
            role="search"
            className={`gn-rise mt-8 flex items-center gap-2 rounded-2xl border bg-white/10 p-2 backdrop-blur-md transition-all duration-300 sm:gap-3 sm:p-2.5 ${
              focused
                ? "border-[#FACC15]/60 shadow-[0_0_0_4px_rgba(250,204,21,0.15)]"
                : "border-white/15 shadow-lg shadow-black/20"
            }`}
          >
            <Search className="ml-2 h-5 w-5 shrink-0 text-white/50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Ask GeoNaija SI about Nigeria"
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Ask about any State, Capital, Governor, Resource..."
              className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none sm:text-base"
            />
            <button
              type="button"
              aria-label="Voice search (coming soon)"
              disabled
              title="Voice search is coming soon"
              className="shrink-0 rounded-xl p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              <Mic className="h-5 w-5" />
            </button>
            <button
              type="submit"
              className="flex shrink-0 items-center gap-1.5 rounded-xl bg-[#16A34A] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#15803D] sm:px-4 sm:text-sm"
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">Ask SI</span>
            </button>
          </form>

          {/* Stats */}
          <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((s, i) => (
              <StatCard
                key={s.label}
                value={s.value}
                label={s.label}
                suffix={s.suffix}
                delay={0.3 + i * 0.08}
              />
            ))}
          </div>
        </div>

        {/* Right column: real, live Nigeria map */}
        <div id="atlas" className="order-first scroll-mt-24 lg:order-last">
          <div className="h-85 overflow-hidden rounded-3xl border border-white/15 bg-white/5 shadow-2xl shadow-black/30 backdrop-blur-sm sm:h-105">
<NigeriaMap onStateSelect={(name) => router.push(`/states/${encodeURIComponent(name)}`)} />          </div>
        </div>
      </div>
    </section>
  );
}