"use client";

import { useState } from "react";
import Link from "next/link";
import SiteNav from "../../components/geonaija/SiteNav";
import SiteFooter from "../../components/geonaija/SiteFooter";
import { lifeTitle, type LifeScenario } from "@/lib/games/life";
import { DB_ADVICE, type DbIssue } from "@/lib/db-health";

export default function LifeClient({ scenarios, stateCount = 0, dbIssue = "NONE" }: { scenarios: LifeScenario[]; stateCount?: number; dbIssue?: DbIssue }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [streak, setStreak] = useState(0);
  const [points, setPoints] = useState(0);

  const done = i >= scenarios.length;
  const s = scenarios[i];

  function choose(name: string) {
    if (picked || !s) return;
    setPicked(name);
    if (name === s.answer) {
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      setCorrect((c) => c + 1);
      setPoints((p) => p + 10 + Math.min(nextStreak - 1, 5) * 2); // streak bonus
    } else setStreak(0);
  }

  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/games" />
      <div className="mx-auto max-w-2xl p-5 sm:p-8">
        <Link href="/games" className="text-xs text-primary hover:underline">← All games</Link>
        <h1 className="mt-2 font-display text-2xl font-bold text-ink">GeoNaija Life</h1>
        <p className="text-sm text-muted">Where in Nigeria would you build your life or business? Answers come from GeoNaija&apos;s state data.</p>

        {scenarios.length === 0 ? (
          <div className="mt-6 rounded-xl border border-border bg-white p-4 text-sm text-muted" role="alert">
            {dbIssue !== "NONE" ? (
              <>
                <p className="font-semibold text-ink">{dbIssue === "MISSING_TABLES" ? "The database isn’t set up yet." : "GeoNaija can’t use its database right now."}</p>
                <p className="mt-1">{DB_ADVICE[dbIssue]}</p>
              </>
            ) : stateCount === 0 ? (
              <>
                <p className="font-semibold text-ink">The database is connected but has no states yet.</p>
                <p className="mt-1">Load the data with <code>npm run db:setup</code>, then refresh this page.</p>
              </>
            ) : (
              <>
                <p className="font-semibold text-ink">Only {stateCount} state{stateCount === 1 ? "" : "s"} found — the game needs at least 4 to build fair questions.</p>
                <p className="mt-1">Run <code>npm run db:setup</code> to load all 37.</p>
              </>
            )}
          </div>
        ) : done ? (
          <div className="mt-6 rounded-xl border border-border bg-white p-6 text-center">
            <p className="text-sm text-muted">Your Life rank</p>
            <p className="font-display text-3xl font-bold text-primary">{lifeTitle(correct, scenarios.length)}</p>
            <p className="mt-2 text-ink">{correct} / {scenarios.length} correct · {points} life points</p>
            <a href="/games/life" className="mt-5 inline-block rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white">Play again</a>
          </div>
        ) : (
          <div className="mt-6 rounded-xl border border-border bg-white p-5">
            <div className="flex items-center justify-between text-xs text-muted">
              <span>Round {i + 1} of {scenarios.length}</span>
              <span>{points} pts{streak > 1 ? ` · 🔥 ${streak} streak` : ""}</span>
            </div>
            <p className="mt-3 text-xs font-semibold uppercase tracking-wide text-primary">{s.emoji} {s.persona}</p>
            <h2 className="mt-1 font-display text-lg font-semibold text-ink">{s.prompt}</h2>
            <div className="mt-4 grid gap-2 sm:grid-cols-2">
              {s.options.map((o) => {
                const state = !picked ? "idle" : o === s.answer ? "right" : o === picked ? "wrong" : "dim";
                const cls = { idle: "border-border bg-white hover:border-primary", right: "border-primary bg-mint text-primary", wrong: "border-red-400 bg-red-50 text-red-700", dim: "border-border bg-white opacity-50" }[state];
                return (
                  <button key={o} onClick={() => choose(o)} disabled={Boolean(picked)} className={`rounded-lg border px-4 py-3 text-left text-sm font-medium ${cls}`}>
                    {o}
                  </button>
                );
              })}
            </div>
            {picked && (
              <div className="mt-4 rounded-lg bg-page p-3 text-sm" aria-live="polite">
                <p className="font-semibold text-ink">{picked === s.answer ? "Correct!" : `Not quite — it's ${s.answer}.`}</p>
                <p className="mt-1 text-muted">{s.explanation}</p>
                <button onClick={() => { setI((n) => n + 1); setPicked(null); }} className="mt-3 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white">
                  {i + 1 === scenarios.length ? "See my rank" : "Next"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}
