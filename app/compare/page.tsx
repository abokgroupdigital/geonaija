"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { getStateDetails, getStateDetailsByName, getStats } from "../actions";

type NigeriaMapProps = {
  onStateSelect: (name: string, iso: string) => void;
  onStateHover: (iso: string) => void;
};

const NigeriaMap = dynamic<NigeriaMapProps>(() => import("../components/NigeriaMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center text-sm text-muted">Loading map…</div>
  ),
});

const ZONES = [
  { name: "South West", color: "#2E8B5A", states: "Lagos, Ogun, Oyo, Osun, Ondo, Ekiti" },
  { name: "South South", color: "#D4A017", states: "Rivers, Bayelsa, Delta, Edo, Akwa Ibom, Cross River" },
  { name: "South East", color: "#7DBFA0", states: "Imo, Anambra, Enugu, Ebonyi, Abia" },
  { name: "North Central", color: "#A87C0E", states: "Kogi, Benue, Niger, Plateau, Nasarawa, Kwara, FCT" },
  { name: "North West", color: "#374151", states: "Kano, Kaduna, Sokoto, Kebbi, Zamfara, Katsina, Jigawa" },
  { name: "North East", color: "#6B7280", states: "Borno, Adamawa, Gombe, Yobe, Taraba, Bauchi" },
];

type StateData = Awaited<ReturnType<typeof getStateDetails>>;

function titleCase(s: string) {
  return s.toLowerCase().split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

export default function Home() {
  const [selectedName, setSelectedName] = useState<string | null>(null);
  const [stateData, setStateData] = useState<StateData>(null);
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<{ statesWithData: number; totalResources: number } | null>(null);
  const cacheRef = useRef<Map<string, StateData>>(new Map());

  useEffect(() => {
    getStats().then(setStats);

    const params = new URLSearchParams(window.location.search);
    const name = params.get("state");
    if (name) {
      getStateDetailsByName(name).then((data: StateData | null) => {
        if (data) {
          setSelectedName(data.name);
          setStateData(data);
        }
      });
    }
  }, []);

  async function loadState(iso: string) {
    if (cacheRef.current.has(iso)) return cacheRef.current.get(iso)!;
    const data = await getStateDetails(iso);
    cacheRef.current.set(iso, data);
    return data;
  }

  async function handleStateSelect(name: string, iso: string) {
    setSelectedName(name);
    if (cacheRef.current.has(iso)) {
      setStateData(cacheRef.current.get(iso)!);
      setLoading(false);
      return;
    }
    setLoading(true);
    const data = await loadState(iso);
    setStateData(data);
    setLoading(false);
  }

  function handleStateHover(iso: string) {
    if (!cacheRef.current.has(iso)) loadState(iso);
  }

  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <div className="font-display text-base font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </div>h
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">
            Map
          </Link>
          <Link href="/states" className="text-xs font-medium text-white/70 hover:text-white">
            States
          </Link>
         <Link href="/resources" className="text-xs font-medium text-white/70 hover:text-white">
            Resources
          </Link>
          <Link href="/compare" className="text-xs font-medium text-white/70 hover:text-white">
            Compare
          </Link>
        </div>
      </nav>

      <section className="bg-primary px-5 py-10 text-center sm:px-8">
        <span className="inline-block rounded-full bg-gold/20 px-3 py-1 text-[11px] font-medium tracking-wide text-gold">
          37 States &amp; FCT · Live Data
        </span>
        <h1 className="mt-3 font-display text-2xl font-bold text-white sm:text-4xl">
          Explore Nigeria, State by State
        </h1>
        <p className="mx-auto mt-2 max-w-lg text-sm text-white/75">
          The interactive platform for Nigerian states, resources, and investment data
        </p>
        <div className="mx-auto mt-5 flex h-11 max-w-md items-center gap-2 rounded-lg bg-white px-4">
          <span className="text-muted">🔍</span>
          <span className="flex-1 text-left text-sm text-faint">Search — coming soon</span>
        </div>
      </section>

      <section className="flex flex-wrap justify-center gap-8 bg-primary-dark px-5 py-4 sm:gap-12">
        <Stat num="37" label="States & FCT" />
        <Stat num={stats ? String(stats.statesWithData) : "…"} label="States profiled so far" />
        <Stat num={stats ? String(stats.totalResources) : "…"} label="Resources catalogued" />
        <Stat num="6" label="Geo Zones" />
      </section>

      <section className="grid gap-0 sm:grid-cols-[1fr_260px]">
        <div className="h-105 border-b border-border bg-mint sm:h-130 sm:border-b-0 sm:border-r">
          <NigeriaMap onStateSelect={handleStateSelect} onStateHover={handleStateHover} />
        </div>

        <div className="bg-white p-4">
          {!selectedName ? (
            <>
              <h2 className="mb-3 font-display text-sm font-semibold text-ink">Browse by Zone</h2>
              <div className="flex flex-col gap-2">
                {ZONES.map((z) => (
                  <div key={z.name} className="rounded-md border border-border p-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-medium text-body">
                      <span className="inline-block h-2 w-2 rounded-full" style={{ background: z.color }} />
                      {z.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-muted">{z.states}</div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <StateSummary name={selectedName} data={stateData} loading={loading} onClose={() => setSelectedName(null)} />
          )}
        </div>
      </section>

      <section className="grid gap-3 p-4 sm:grid-cols-3 sm:p-6">
        <FeatureCard icon="📍" title="State Explorer" desc="Full profiles for all 37 states — history, resources, governors, tourism" />
        <FeatureCard icon="💎" title="Resource Explorer" desc="Search minerals and natural resources across all states" />
        <FeatureCard icon="⚖️" title="Compare States" desc="Side-by-side comparison of any two Nigerian states" />
      </section>

      <footer className="flex flex-col items-center justify-between gap-1 bg-primary-dark px-5 py-3 text-center sm:flex-row sm:px-8 sm:text-left">
        <div className="font-display text-xs font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </div>
        <div className="text-[10px] text-white/50">
          State boundaries: geoBoundaries.org (CC-BY 4.0) · Base map: © OpenStreetMap contributors
        </div>
      </footer>
    </main>
  );
}

function Stat({ num, label }: { num: string; label: string }) {
  return (
    <div className="text-center">
      <div className="font-display text-lg font-bold text-gold">{num}</div>
      <div className="text-[10px] text-white/65">{label}</div>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: string; title: string; desc: string }) {
  return (
    <div className="rounded-lg border border-border bg-white p-4">
      <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-md bg-mint text-sm">{icon}</div>
      <div className="mb-1 font-display text-sm font-semibold text-ink">{title}</div>
      <div className="text-xs text-muted">{desc}</div>
    </div>
  );
}

function StateSummary({
  name,
  data,
  loading,
  onClose,
}: {
  name: string;
  data: StateData;
  loading: boolean;
  onClose: () => void;
}) {
  return (
    <div>
      <button onClick={onClose} className="mb-3 text-xs font-medium text-muted hover:text-body">
        ← Back to zones
      </button>

      {loading && <p className="text-sm text-muted">Loading {name}…</p>}

      {!loading && !data && (
        <div>
          <h3 className="font-display text-base font-bold text-ink">{name}</h3>
          <p className="mt-2 text-xs text-muted">
            No data yet for this state — more are coming zone by zone.
          </p>
        </div>
      )}

      {!loading && data && (
        <div>
          <div className="mb-3 rounded-lg border border-border p-3 text-center">
            <div className="mx-auto mb-1.5 flex h-10 w-10 items-center justify-center rounded-full bg-mint text-primary">
              👤
            </div>
            <div className="font-display text-xs font-semibold text-ink">{data.governorName ?? "—"}</div>
            <div className="mt-0.5 text-[10px] text-muted">Governor</div>
          </div>

          <h3 className="font-display text-base font-bold text-ink">{data.name} State</h3>
          <div className="mt-2 flex flex-col gap-1">
            <InfoRow k="Zone" v={titleCase(data.geopoliticalZone)} />
            <InfoRow k="Capital" v={data.capital} />
            <InfoRow k="Population" v={data.population.toLocaleString()} />
            <InfoRow k="Area" v={`${data.landAreaKm2.toLocaleString()} km²`} />
          </div>

          {data.resources.length > 0 && (
            <div className="mt-3">
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-ink">Resources</div>
              <div className="flex flex-wrap gap-1">
                {data.resources.map((r) => (
                  <span key={r.id} className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-medium text-primary">
                    {r.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function InfoRow({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-border-soft py-1">
      <span className="text-[10px] text-muted">{k}</span>
      <span className="text-[10px] font-medium text-body">{v}</span>
    </div>
  );
}