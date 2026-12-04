"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import SiteNav from "../../components/geonaija/SiteNav";
import SiteFooter from "../../components/geonaija/SiteFooter";

const PuzzleMap = dynamic(() => import("./PuzzleMap"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-muted">Loading map…</div>,
});

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export default function PuzzleClient() {
  const [allNames, setAllNames] = useState<string[]>([]);
  const [pieces, setPieces] = useState<string[]>([]);
  const [solved, setSolved] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);
  const [flash, setFlash] = useState<"correct" | "wrong" | "pick" | null>(null);

  const selectedRef = useRef<string | null>(null);
  const solvedRef = useRef<string[]>([]);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  useEffect(() => {
    solvedRef.current = solved;
  }, [solved]);

  useEffect(() => {
    type GeoJsonFeature = {
      properties: {
        shapeName?: string | null;
      };
    };

    fetch("/data/nigeria-states.geojson")
      .then((res) => res.json())
      .then((data: { features?: GeoJsonFeature[] }) => {
        const names: string[] = Array.from(
          new Set(
            (data.features ?? [])
              .map((feature) => feature.properties.shapeName)
              .filter((name): name is string => typeof name === "string" && name.trim().length > 0)
          )
        );
        setAllNames(names);
        setPieces(shuffle(names));
      })
      .catch((err) => console.error("Failed to load states:", err));
  }, []);

  function restart() {
    setPieces(shuffle(allNames));
    setSolved([]);
    setSelected(null);
    setMistakes(0);
    setFlash(null);
  }

  const handleMapClick = useCallback((name: string) => {
    const currentSelected = selectedRef.current;
    const currentSolved = solvedRef.current;
    if (currentSolved.includes(name)) return;
    if (!currentSelected) {
      setFlash("pick");
      setTimeout(() => setFlash(null), 1500);
      return;
    }

    if (name === currentSelected) {
      setSolved((s) => [...s, currentSelected]);
      setPieces((p) => p.filter((n) => n !== currentSelected));
      setFlash("correct");
      setSelected(null);
    } else {
      setMistakes((m) => m + 1);
      setFlash("wrong");
    }

    setTimeout(() => setFlash(null), 500);
  }, []);

  const complete = allNames.length > 0 && solved.length === allNames.length;

  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/games" />

      <div className="mx-auto max-w-5xl p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-xl font-bold text-ink">Nigeria Map Puzzle</h1>
          <Link href="/games" className="text-xs font-medium text-muted hover:text-primary">
            ← Back to Games
          </Link>
        </div>
        <p className="mt-1 text-sm text-muted">
          Select a state name below, then click where it belongs on the map. No timer — place all 37.
        </p>

        <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-white p-3 text-sm shadow-sm">
          <span className="text-body">Placed: <strong>{solved.length} / {allNames.length || 37}</strong></span>
          <span className="text-body">Mistakes: <strong>{mistakes}</strong></span>
          {selected && (
            <span className="rounded-full bg-mint px-3 py-1 text-xs font-medium text-primary">
              Selected: {selected} — now click the map
            </span>
          )}
        </div>

        {flash && (
          <div className={`mt-2 rounded-lg p-2 text-center text-sm font-medium ${
            flash === "correct" ? "bg-mint text-primary" : flash === "pick" ? "bg-amber-50 text-amber-800" : "bg-red-50 text-red-700"
          }`}>
            {flash === "correct" ? "Correct!" : flash === "pick" ? "Pick a state name from the list first." : "Not that one — try again"}
          </div>
        )}

        {complete && (
          <div className="mt-3 rounded-xl border border-primary bg-mint p-4 text-center shadow-sm">
            <p className="font-display text-lg font-bold text-primary">Puzzle complete!</p>
            <p className="mt-1 text-sm text-primary">All 37 placed, with {mistakes} mistake{mistakes === 1 ? "" : "s"}.</p>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                onClick={restart}
                className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Play again
              </button>
              <Link
                href="/games"
                className="rounded-lg border border-primary bg-white px-5 py-2 text-sm font-semibold text-primary hover:bg-mint"
              >
                Back to Games
              </Link>
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_220px]">
          <div className="h-105 overflow-hidden rounded-xl border border-border shadow-sm sm:h-130">
            <PuzzleMap solvedNames={solved} onStateClick={handleMapClick} />
          </div>

          <div className="rounded-xl border border-border bg-white p-3 shadow-sm">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-muted">
              Remaining pieces ({pieces.length})
            </p>
            <div className="flex max-h-115 flex-col gap-1.5 overflow-y-auto">
              {pieces.map((name) => (
                <button
                  key={name}
                  onClick={() => setSelected(name)}
                  className={`rounded-md border px-3 py-1.5 text-left text-xs font-medium transition-colors ${
                    selected === name
                      ? "border-primary bg-mint text-primary"
                      : "border-border bg-white text-body hover:border-primary"
                  }`}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <SiteFooter />
    </main>
  );
}