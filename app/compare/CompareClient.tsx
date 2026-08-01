"use client";

import { useState } from "react";
import Link from "next/link";
import { getStateDetails } from "../actions";

type StateData = Awaited<ReturnType<typeof getStateDetails>>;
type StateLite = { id: string; name: string };

function titleCase(s: string) {
  return s.toLowerCase().split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

export default function CompareClient({
  options,
  initialIsoA,
  initialIsoB,
  initialStateA,
  initialStateB,
}: {
  options: StateLite[];
  initialIsoA: string;
  initialIsoB: string;
  initialStateA: StateData;
  initialStateB: StateData;
}) {
  const [isoA, setIsoA] = useState(initialIsoA);
  const [isoB, setIsoB] = useState(initialIsoB);
  const [stateA, setStateA] = useState<StateData>(initialStateA);
  const [stateB, setStateB] = useState<StateData>(initialStateB);
  const [loading, setLoading] = useState(false);

  async function handleChangeA(iso: string) {
    setIsoA(iso);
    setLoading(true);
    setStateA(await getStateDetails(iso));
    setLoading(false);
  }

  async function handleChangeB(iso: string) {
    setIsoB(iso);
    setLoading(true);
    setStateB(await getStateDetails(iso));
    setLoading(false);
  }

  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Map</Link>
          <Link href="/states" className="text-xs font-medium text-white/70 hover:text-white">States</Link>
          <Link href="/resources" className="text-xs font-medium text-white/70 hover:text-white">Natural Resources</Link>
          <Link href="/compare" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">Compare</Link>
          <Link href="/quiz" className="text-xs font-medium text-white/70 hover:text-white">Quiz</Link>
          <Link href="/game" className="text-xs font-medium text-white/70 hover:text-white">Game</Link>
        </div>
      </nav>

      <div className="border-b border-border bg-white px-5 py-3.5 sm:px-8">
        <div className="font-display text-base font-bold text-ink">State Comparison Tool</div>
        <div className="mt-0.5 text-[11px] text-muted">
          Select two states to compare side by side. Gold star (★) marks the leading value in each category.
        </div>
      </div>

      <div className="grid grid-cols-[1fr_40px_1fr] items-center gap-2.5 border-b border-border bg-white px-5 py-3.5 sm:px-8">
        <StateSelect value={isoA} onChange={handleChangeA} options={options} label="State A" />
        <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-white">
          VS
        </div>
        <StateSelect value={isoB} onChange={handleChangeB} options={options} label="State B" />
      </div>

      {loading ? (
        <p className="p-8 text-center text-sm text-muted">Loading…</p>
      ) : stateA && stateB ? (
        <CompareTable a={stateA} b={stateB} />
      ) : (
        <p className="p-8 text-center text-sm text-muted">
          One or both selected states don&apos;t have data yet — pick two profiled states to compare.
        </p>
      )}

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

function StateSelect({
  value,
  onChange,
  options,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  options: StateLite[];
  label: string;
}) {
  return (
    <label className="block rounded-lg border-[1.5px] border-primary px-3 py-2">
      <div className="text-[10px] text-muted">{label}</div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent font-display text-[13px] font-semibold text-ink outline-none"
      >
        {options.map((o) => (
          <option key={o.id} value={o.id}>{o.name}</option>
        ))}
      </select>
    </label>
  );
}

function CompareTable({ a, b }: { a: NonNullable<StateData>; b: NonNullable<StateData> }) {
  return (
    <div>
      <div className="grid grid-cols-[140px_1fr_1fr] border-b-2 border-border bg-white">
        <div />
        <div className="p-3">
          <div className="text-[9px] font-semibold uppercase tracking-wide text-muted">State A</div>
          <div className="font-display text-sm font-bold text-primary">{a.name} State</div>
          <div className="mt-0.5 text-[10px] text-muted">{titleCase(a.geopoliticalZone)}</div>
        </div>
        <div className="p-3">
          <div className="text-[9px] font-semibold uppercase tracking-wide text-muted">State B</div>
          <div className="font-display text-sm font-bold text-accent-blue">{b.name} State</div>
          <div className="mt-0.5 text-[10px] text-muted">{titleCase(b.geopoliticalZone)}</div>
        </div>
      </div>

      <SectionLabel text="📊 Demographics" />
      <NumberRow label="Population" a={a.population} b={b.population} format={(n) => n.toLocaleString()} />
      <NumberRow label="Land Area (km²)" a={a.landAreaKm2} b={b.landAreaKm2} format={(n) => n.toLocaleString()} />
      <TextRow label="Date Created" a={a.dateCreated} b={b.dateCreated} />

      <SectionLabel text="⛏️ Natural Resources" />
      <NumberRow label="Natural resource count" a={a.resources.length} b={b.resources.length} format={(n) => String(n)} />
      <PillRow label="Key natural resources" a={a.resources.map((r) => r.name)} b={b.resources.map((r) => r.name)} />

      <SectionLabel text="🏗️ Infrastructure" />
      <NumberRow label="Institutions" a={a.notableInstitutions.length} b={b.notableInstitutions.length} format={(n) => String(n)} />
      <TextRow label="Geopolitical Zone" a={titleCase(a.geopoliticalZone)} b={titleCase(b.geopoliticalZone)} />
    </div>
  );
}

function SectionLabel({ text }: { text: string }) {
  return (
    <div className="border-y border-border bg-page px-3.5 py-1.5 text-[10px] font-semibold uppercase tracking-wide text-body">
      {text}
    </div>
  );
}

function NumberRow({ label, a, b, format }: { label: string; a: number; b: number; format: (n: number) => string }) {
  const max = Math.max(a, b) || 1;
  return (
    <div className="grid grid-cols-[140px_1fr_1fr] border-b border-border-soft bg-white">
      <div className="flex items-center p-2.5 text-[11px] text-muted">{label}</div>
      <Cell winner={a > b} value={format(a)} pct={(a / max) * 100} color="#0A5C36" />
      <Cell winner={b > a} value={format(b)} pct={(b / max) * 100} color="#2563EB" />
    </div>
  );
}

function Cell({ winner, value, pct, color }: { winner: boolean; value: string; pct: number; color: string }) {
  return (
    <div className={`flex items-center gap-1.5 p-2.5 text-xs font-medium ${winner ? "font-semibold text-ink" : "text-body"}`}>
      {winner && (
        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-gold text-[8px] font-bold text-white">★</span>
      )}
      {value}
      <div className="ml-1 h-1.5 flex-1 overflow-hidden rounded bg-border-soft">
        <div className="h-1.5 rounded" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

function TextRow({ label, a, b }: { label: string; a: string; b: string }) {
  return (
    <div className="grid grid-cols-[140px_1fr_1fr] border-b border-border-soft bg-white">
      <div className="flex items-center p-2.5 text-[11px] text-muted">{label}</div>
      <div className="flex items-center p-2.5 text-xs font-medium text-body">{a}</div>
      <div className="flex items-center p-2.5 text-xs font-medium text-body">{b}</div>
    </div>
  );
}

function PillRow({ label, a, b }: { label: string; a: string[]; b: string[] }) {
  return (
    <div className="grid grid-cols-[140px_1fr_1fr] border-b border-border-soft bg-white">
      <div className="flex items-center p-2.5 text-[11px] text-muted">{label}</div>
      <div className="flex flex-wrap items-center gap-1 p-2.5">
        {a.map((r) => (
          <span key={r} className="rounded-full bg-mint px-1.5 py-0.5 text-[9px] font-medium text-primary">{r}</span>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-1 p-2.5">
        {b.map((r) => (
          <span key={r} className="rounded-full bg-[#E6F1FB] px-1.5 py-0.5 text-[9px] font-medium text-accent-blue">{r}</span>
        ))}
      </div>
    </div>
  );
}