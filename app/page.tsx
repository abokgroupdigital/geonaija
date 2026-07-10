"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

const NigeriaMap = dynamic(() => import("./components/NigeriaMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center font-mono text-sm text-parchment/60">
      Loading map…
    </div>
  ),
});

export default function Home() {
  const [selected, setSelected] = useState<{ name: string; iso: string } | null>(
    null
  );

  return (
    <main className="flex min-h-screen flex-col bg-ink text-parchment">
      <header className="border-b border-line/40 px-6 py-5 sm:px-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-line">
          Federal Republic of Nigeria — 36 States + FCT
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">
          GeoNaija
        </h1>
      </header>

      <section className="flex flex-1 flex-col gap-4 p-4 sm:p-6">
        <div className="flex items-baseline justify-between font-mono text-sm text-line">
          <span>Click any state to select it</span>
          <span>
            {selected ? `Selected: ${selected.name} (${selected.iso})` : "No state selected"}
          </span>
        </div>

        <div className="relative flex-1 overflow-hidden rounded-sm border border-line/50">
          <NigeriaMap onStateSelect={(name, iso) => setSelected({ name, iso })} />
        </div>
      </section>

      <footer className="border-t border-line/40 px-6 py-3 text-xs text-line sm:px-10">
        State boundaries: geoBoundaries.org (CC-BY 4.0) · Base map: © OpenStreetMap contributors
      </footer>
    </main>
  );
}