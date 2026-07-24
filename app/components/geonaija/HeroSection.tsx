"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { Mic, Sparkles, Search } from "lucide-react";
import StatCard from "./StatCard";
import { getStats } from "@/app/actions";

const NigeriaMap = dynamic(() => import("@/app/components/NigeriaMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-white/50">
      Loading map…
    </div>
  ),
});

export default function HeroSection() {
  const [focused, setFocused] = useState(false);
  const [resourceCount, setResourceCount] = useState<number | null>(null);
  const router = useRouter();

  useEffect(() => {
    getStats().then((s) => setResourceCount(s.totalResources));
  }, []);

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
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="text-4xl font-extrabold leading-[1.1] tracking-tight text-white sm:text-5xl lg:text-6xl"
          >
            Discover Nigeria{" "}
            <span className="bg-linear-to-r from-[#FACC15] to-[#facc15cc] bg-clip-text text-transparent">
              Like Never Before
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
            className="mt-5 text-lg font-medium text-white/90 sm:text-xl"
          >
            Explore all 36 States + FCT in one powerful platform.
          </motion.p>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.18, ease: "easeOut" }}
            className="mt-3 max-w-xl text-sm text-white/60 sm:text-base"
          >
            Capitals, governors, natural resources, population data, and more —
            searchable in seconds, built for Nigerians and the Nigeria-curious alike.
          </motion.p>

          {/* Search bar */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.26, ease: "easeOut" }}
            className={`mt-8 flex items-center gap-2 rounded-2xl border bg-white/10 p-2 backdrop-blur-md transition-all duration-300 sm:gap-3 sm:p-2.5 ${
              focused
                ? "border-[#FACC15]/60 shadow-[0_0_0_4px_rgba(250,204,21,0.15)]"
                : "border-white/15 shadow-lg shadow-black/20"
            }`}
          >
            <Search className="ml-2 h-5 w-5 shrink-0 text-white/50" />
            <input
              type="text"
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              placeholder="Search any State, Capital, Governor, Mineral Resource..."
              className="min-w-0 flex-1 bg-transparent text-sm text-white placeholder:text-white/40 focus:outline-none sm:text-base"
            />
            <button
              aria-label="Voice search"
              className="shrink-0 rounded-xl p-2 text-white/60 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
            >
              <Mic className="h-5 w-5" />
            </button>
            <button
              type="button"
              disabled
              title="AI Search is coming soon — try the regular search above for now."
              className="flex shrink-0 cursor-not-allowed items-center gap-1.5 rounded-xl bg-white/10 px-3 py-2.5 text-xs font-semibold text-white/40 sm:px-4 sm:text-sm"
            >
              <Sparkles className="h-4 w-4" />
              <span className="hidden sm:inline">AI Search</span>
              <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white/50">
                Soon
              </span>
            </button>
          </motion.div>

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
        <div className="order-first lg:order-last">
          <div className="h-85 overflow-hidden rounded-3xl border border-white/15 bg-white/5 shadow-2xl shadow-black/30 backdrop-blur-sm sm:h-105">
<NigeriaMap onStateSelect={(name) => router.push(`/states/${encodeURIComponent(name)}`)} />          </div>
        </div>
      </div>
    </section>
  );
}