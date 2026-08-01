"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { getAllResources } from "../actions";

type ResourceWithState = Awaited<ReturnType<typeof getAllResources>>[number];

const TYPE_LABELS: Record<string, string> = { MINERAL: "Mineral", AGRICULTURAL: "Agricultural", OTHER: "Other" };
const TYPE_COLORS: Record<string, string> = { MINERAL: "#0A5C36", AGRICULTURAL: "#D4A017", OTHER: "#6B7280" };

function titleCase(s: string) {
  return s.toLowerCase().split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

export default function ResourcesClient({ resources }: { resources: ResourceWithState[] }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | "MINERAL" | "AGRICULTURAL" | "OTHER">("ALL");

  const filtered = useMemo(() => {
    return resources.filter((r) => {
      const q = search.toLowerCase();
      const matchesSearch = r.name.toLowerCase().includes(q) || r.state.name.toLowerCase().includes(q);
      const matchesType = typeFilter === "ALL" || r.type === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [resources, search, typeFilter]);

  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">Geo<span className="text-gold">Naija</span></Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Map</Link>
          <Link href="/states" className="text-xs font-medium text-white/70 hover:text-white">States</Link>
          <Link href="/resources" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">Natural Resources</Link>
          <Link href="/compare" className="text-xs font-medium text-white/70 hover:text-white">Compare</Link>
          <Link href="/quiz" className="text-xs font-medium text-white/70 hover:text-white">Quiz</Link>
          <Link href="/game" className="text-xs font-medium text-white/70 hover:text-white">Game</Link>
        </div>
      </nav>

      <div className="border-b border-border bg-white px-5 py-3.5 sm:px-8">
        <div className="font-display text-base font-bold text-ink">Natural Resources</div>
        <div className="mt-0.5 text-[11px] text-muted">{resources.length} natural resources catalogued so far, across profiled states</div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-border bg-white px-5 py-3 sm:px-8">
        <div className="flex h-8 max-w-xs flex-1 items-center gap-1.5 rounded-md border border-border px-2.5">
          <span className="text-xs text-muted">🔍</span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search natural resources or states…"
            className="w-full bg-transparent text-xs text-body outline-none placeholder:text-faint"
          />
        </div>
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value as typeof typeFilter)} className="h-8 rounded-md border border-border bg-white px-2 text-xs text-body">
          <option value="ALL">All types</option>
          <option value="MINERAL">Mineral</option>
          <option value="AGRICULTURAL">Agricultural</option>
          <option value="OTHER">Other</option>
        </select>
      </div>

      {filtered.length === 0 && <p className="p-8 text-center text-sm text-muted">No natural resources match that search.</p>}

      <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 sm:p-6 md:grid-cols-3">
        {filtered.map((r) => (
          <Link key={r.id} href={`/states/${encodeURIComponent(r.state.name)}`} className="rounded-lg border border-border bg-white p-3.5 hover:border-primary">
            <span className="inline-block rounded-full px-2 py-0.5 text-[9px] font-medium text-white" style={{ background: TYPE_COLORS[r.type] }}>{TYPE_LABELS[r.type]}</span>
            <div className="mt-1.5 font-display text-sm font-semibold text-ink">{r.name}</div>
            <div className="text-[11px] text-muted">{r.state.name} · {titleCase(r.state.geopoliticalZone)}</div>
            {r.description && <p className="mt-1.5 line-clamp-2 text-[11px] text-body">{r.description}</p>}
          </Link>
        ))}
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