"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import SiteNav from "../../components/geonaija/SiteNav";
import SiteFooter from "../../components/geonaija/SiteFooter";

const GameMap = dynamic(() => import("./GameMap"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-muted">Loading map…</div>,
});

const ROUND_SECONDS = 15;
const STARTING_LIVES = 3;

export default function GameClient() {
  const [allNames, setAllNames] = useState<string[]>([]);
  const [phase, setPhase] = useState<"idle" | "playing" | "over">("idle");
  const [target, setTarget] = useState("");
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(STARTING_LIVES);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [feedback, setFeedback] = useState<"correct" | "wrong" | null>(null);

  const livesRef = useRef(STARTING_LIVES);
  const targetRef = useRef("");

  useEffect(() => {
    type GeoJsonFeature = {
      properties?: {
        shapeName?: string | null;
      };
    };

    fetch("/data/nigeria-states.geojson")
      .then((res) => res.json())
      .then((data: { features?: GeoJsonFeature[] }) => {
        const names: string[] = Array.from(
          new Set(
            (data.features ?? [])
              .map((feature) => feature.properties?.shapeName)
              .filter((name): name is string => typeof name === "string")
          )
        );
        setAllNames(names);
      })
      .catch((err) => console.error("Failed to load states:", err));
  }, []);

  function pickNextTarget(names: string[], avoid: string) {
    const pool = names.filter((n) => n !== avoid);
    const pick = pool[Math.floor(Math.random() * pool.length)] ?? names[0];
    targetRef.current = pick;
    setTarget(pick);
  }

  function startGame() {
    setScore(0);
    livesRef.current = STARTING_LIVES;
    setLives(STARTING_LIVES);
    setFeedback(null);
    setPhase("playing");
    pickNextTarget(allNames, "");
    setTimeLeft(ROUND_SECONDS);
  }

  const endRound = useCallback(
    (correct: boolean) => {
      setFeedback(correct ? "correct" : "wrong");
      if (correct) {
        setScore((s) => s + 1);
      } else {
        livesRef.current -= 1;
        setLives(livesRef.current);
      }

      setTimeout(() => {
        if (livesRef.current <= 0) {
          setPhase("over");
        } else {
          pickNextTarget(allNames, targetRef.current);
          setTimeLeft(ROUND_SECONDS);
          setFeedback(null);
        }
      }, 900);
    },
    [allNames]
  );

  function handleGuess(name: string, correct: boolean) {
    if (feedback || phase !== "playing") return;
    endRound(correct);
  }

  useEffect(() => {
    if (phase !== "playing" || feedback) return;
    if (timeLeft <= 0) {
      const timeoutId = setTimeout(() => endRound(false), 0);
      return () => clearTimeout(timeoutId);
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, feedback, timeLeft, endRound]);

  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/games" />

      <div className="mx-auto max-w-3xl p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-xl font-bold text-ink">Find the State</h1>
          <Link href="/games" className="text-xs font-medium text-muted hover:text-primary">
            ← Back to Games
          </Link>
        </div>
        <p className="mt-1 text-sm text-muted">
          Click the named state on the map before time runs out. Covers all 37 states, no login needed.
        </p>

        {phase === "idle" && (
          <div className="mt-6 rounded-xl border border-border bg-white p-8 text-center shadow-sm">
            <button
              onClick={startGame}
              disabled={allNames.length === 0}
              className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50"
            >
              {allNames.length === 0 ? "Loading…" : "Start Game"}
            </button>
          </div>
        )}

        {phase === "over" && (
          <div className="mt-6 rounded-xl border border-border bg-white p-8 text-center shadow-sm">
            <h2 className="font-display text-lg font-bold text-ink">Game over!</h2>
            <p className="mt-2 text-3xl font-bold text-primary">{score}</p>
            <p className="text-xs text-muted">states found</p>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                onClick={startGame}
                className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Play again
              </button>
              <Link
                href="/games"
                className="rounded-lg border border-primary bg-white px-6 py-3 text-sm font-semibold text-primary hover:bg-mint"
              >
                Back to Games
              </Link>
            </div>
          </div>
        )}

        {phase === "playing" && (
          <>
            <div className="mt-4 flex items-center justify-between rounded-xl border border-border bg-white p-3 shadow-sm">
              <div>
                <span className="text-[10px] uppercase tracking-wide text-muted">Find</span>
                <div className="font-display text-lg font-bold text-ink">{target}</div>
              </div>
              <div className="flex items-center gap-4 text-sm">
                <span className="text-body">Score: <strong>{score}</strong></span>
                <span className="text-body">Lives: <strong>{"❤️".repeat(lives)}</strong></span>
                <span className={`font-mono font-bold ${timeLeft <= 5 ? "text-red-600" : "text-ink"}`}>
                  {timeLeft}s
                </span>
              </div>
            </div>

            {feedback && (
              <div
                className={`mt-2 rounded-lg p-2 text-center text-sm font-medium ${
                  feedback === "correct" ? "bg-mint text-primary" : "bg-red-50 text-red-700"
                }`}
              >
                {feedback === "correct" ? "Correct!" : `Not quite — that was ${target}`}
              </div>
            )}

            <div className="mt-3 h-105 overflow-hidden rounded-xl border border-border shadow-sm sm:h-120">
              <GameMap target={target} onGuess={handleGuess} />
            </div>
          </>
        )}
      </div>

      <SiteFooter />
    </main>
  );
}