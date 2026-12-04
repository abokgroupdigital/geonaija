"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ALL_STATES, ZoneKey } from "../../lib/states-index";

export type Banners = Record<string, { url: string; credit: string | null; license: string | null }>;

const ZONE_LABELS: Record<ZoneKey, string> = {
  SOUTH_WEST: "South West", SOUTH_SOUTH: "South South", SOUTH_EAST: "South East",
  NORTH_CENTRAL: "North Central", NORTH_WEST: "North West", NORTH_EAST: "North East",
};
const ZONE_COLORS: Record<ZoneKey, string> = {
  SOUTH_WEST: "#2E8B5A", SOUTH_SOUTH: "#D4A017", SOUTH_EAST: "#7DBFA0",
  NORTH_CENTRAL: "#A87C0E", NORTH_WEST: "#374151", NORTH_EAST: "#6B7280",
};

/** State card with its approved banner photo behind a dark gradient, so the white text is always readable. */
function BannerCard({ name, capital, zone, banner }: { name: string; capital: string; zone: ZoneKey; banner: Banners[string] }) {
  const [failed, setFailed] = useState(false);
  return (
    <Link href={`/states/${encodeURIComponent(name)}`} className="group relative block h-44 overflow-hidden rounded-xl bg-primary-dark shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      {!failed && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={banner.url} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-105" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20" aria-hidden="true" />
      <div className="relative flex h-full flex-col justify-end p-3 text-white">
        <span className="text-[10px] font-medium uppercase tracking-wider text-gold">{ZONE_LABELS[zone]}</span>
        <span className="font-display text-lg font-bold leading-tight drop-shadow">{name}</span>
        <span className="text-[11px] text-white/80">Capital: {capital}</span>
        {!failed && (banner.credit || banner.license) && <span className="mt-1 truncate text-[9px] text-white/60">Photo: {[banner.credit, banner.license].filter(Boolean).join(" · ")}</span>}
      </div>
    </Link>
  );
}

export default function StatesClient({ profiledNames, banners = {} }: { profiledNames: string[]; banners?: Banners }) {
  const profiledSet = useMemo(() => new Set(profiledNames), [profiledNames]);
  const [search, setSearch] = useState("");
  const [zoneFilter, setZoneFilter] = useState<ZoneKey | "ALL">("ALL");

  const filtered = useMemo(() => {
    return ALL_STATES.filter((s) => {
      const q = search.toLowerCase();
      const matchesSearch = s.name.toLowerCase().includes(q) || s.capital.toLowerCase().includes(q);
      const matchesZone = zoneFilter === "ALL" || s.zone === zoneFilter;
      return matchesSearch && matchesZone;
    });
  }, [search, zoneFilter]);

  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">Geo<span className="text-gold">Naija</span></Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Map</Link>
          <Link href="/states" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">States</Link>
          <Link href="/resources" className="text-xs font-medium text-white/70 hover:text-white">Natural Resources</Link>
          <Link href="/compare" className="text-xs font-medium text-white/70 hover:text-white">Compare</Link>
          <Link href="/quiz" className="text-xs font-medium text-white/70 hover:text-white">Quiz</Link>
          <Link href="/game" className="text-xs font-medium text-white/70 hover:text-white">Game</Link>
        </div>
      </nav>

      <div className="border-b border-border bg-white px-5 py-3.5 sm:px-8">
        <div className="font-display text-base font-bold text-ink">All States</div>
        <div className="mt-0.5 text-[11px] text-muted">{profiledSet.size} of 37 fully profiled so far</div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-white px-5 py-3 sm:px-8">
        <div className="flex h-8 max-w-xs flex-1 items-center gap-1.5 rounded-md border border-border px-2.5">
          <span className="text-xs text-muted">🔍</span>
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search states or capitals…" className="w-full bg-transparent text-xs text-body outline-none placeholder:text-faint" />
        </div>
        <select value={zoneFilter} onChange={(e) => setZoneFilter(e.target.value as ZoneKey | "ALL")} className="h-8 rounded-md border border-border bg-white px-2 text-xs text-body">
          <option value="ALL">All zones</option>
          {Object.entries(ZONE_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 sm:p-6 md:grid-cols-4">
        {filtered.map((s) => {
          const isProfiled = profiledSet.has(s.name);
          if (isProfiled && banners[s.name]) return <BannerCard key={s.name} name={s.name} capital={s.capital} zone={s.zone} banner={banners[s.name]} />;
          return (
            <Link key={s.name} href={isProfiled ? `/states/${encodeURIComponent(s.name)}` : "#"} className={`rounded-lg border border-border bg-white p-3 ${isProfiled ? "cursor-pointer hover:border-primary" : "pointer-events-none opacity-60"}`}>
              <div className="flex items-center gap-1.5">
                <span className="inline-block h-2 w-2 rounded-full" style={{ background: ZONE_COLORS[s.zone] }} />
                <span className="text-[10px] text-muted">{ZONE_LABELS[s.zone]}</span>
              </div>
              <div className="mt-1 font-display text-sm font-semibold text-ink">{s.name}</div>
              <div className="text-[11px] text-muted">Capital: {s.capital}</div>
              <div className="mt-2">
                {isProfiled ? <span className="rounded-full bg-mint px-2 py-0.5 text-[9px] font-medium text-primary">Profiled</span> : <span className="rounded-full bg-border-soft px-2 py-0.5 text-[9px] font-medium text-muted">Coming soon</span>}
              </div>
            </Link>
          );
        })}
      </div>

      <footer className="border-t border-border bg-white px-5 py-4 text-center sm:px-8">
        <div className="flex justify-center gap-4 text-xs text-muted">
          <Link href="/about" className="hover:text-primary">About</Link>
          <Link href="/support" className="hover:text-primary">Support</Link>
          <Link href="/contact" className="hover:text-primary">Contact</Link>
        </div>
      </footer>
    </main>
  );
}