"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { getStateDetails } from "./actions";
import StateDetails from "./components/StateDetails";

const NigeriaMap = dynamic(() => import("./components/NigeriaMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center font-mono text-sm text-parchment/60">
      Loading map…
    </div>
  ),
});

export default function Home() {
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [stateData, setStateData] = useState<Awaited<ReturnType<typeof getStateDetails>>>(null);
  const [loading, setLoading] = useState(false);

  async function handleStateSelect(name: string, iso: string) {
    setSelectedName(name);
    setLoading(true);
    const data = await getStateDetails(iso);
    setStateData(data);
    setLoading(false);
  }

  return (
    <main className="flex min-h-screen flex-col bg-ink text-parchment">
      <header className="border-b border-line/40 px-6 py-5 sm:px-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-line">
          Federal Republic of Nigeria — 36 States + FCT
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold sm:text-4xl">GeoNaija</h1>
      </header>

      <section className="flex flex-1 flex-col sm:flex-row">
        <div className="relative min-h-[50vh] flex-1 overflow-hidden sm:min-h-0">
          <NigeriaMap onStateSelect={handleStateSelect} />
        </div>

        <aside className="w-full border-t border-line/40 sm:w-96 sm:border-t-0 sm:border-l">
          <StateDetails selectedName={selectedName} state={stateData} loading={loading} />
        </aside>
      </section>

      <footer className="border-t border-line/40 px-6 py-3 text-xs text-line sm:px-10">
        State boundaries: geoBoundaries.org (CC-BY 4.0) · Base map: © OpenStreetMap contributors
      </footer>
    </main>
  );
}