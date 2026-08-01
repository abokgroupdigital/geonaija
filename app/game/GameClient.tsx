"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";

const GameMap = dynamic(() => import("./GameMap"), {
  ssr: false,
  loading: () => <div className="flex h-full items-center justify-center text-sm text-muted">Loading map…</div>,
});

const ROUND_SECONDS = 15;
const STARTING_LIVES = 3;

type GeoJsonFeature = {
  properties: {
    shapeName?: string | null;
  };
};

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
    fetch("/data/nigeria-states.geojson")
      .then((res) => res.json())
      .then((data: { features: GeoJsonFeature[] }) => {
        const names: string[] = Array.from(
          new Set(
            data.features
              .map((feature) => feature.properties.shapeName)
              .filter((name): name is string => typeof name === "string" && name.length > 0)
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
      const id = setTimeout(() => {
        if (phase === "playing" && !feedback) {
          endRound(false);
        }
      }, 0);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [phase, feedback, timeLeft, endRound]);

  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Home</Link>
          <Link href="/states" className="text-xs font-medium text-white/70 hover:text-white">States</Link>
          <Link href="/resources" className="text-xs font-medium text-white/70 hover:text-white">Natural Resources</Link>
          <Link href="/compare" className="text-xs font-medium text-white/70 hover:text-white">Compare</Link>
          <Link href="/quiz" className="text-xs font-medium text-white/70 hover:text-white">Quiz</Link>
          <Link href="/game" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">Game</Link>
        </div>
      </nav>

      <div className="mx-auto max-w-3xl p-4 sm:p-6">
        <h1 className="font-display text-xl font-bold text-ink">Find the State</h1>
        <p className="mt-1 text-sm text-muted">
          Click the named state on the map before time runs out. Covers all 37 states, no login needed.
        </p>

        {phase === "idle" && (
          <div className="mt-6 rounded-lg border border-border bg-white p-8 text-center">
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
          <div className="mt-6 rounded-lg border border-border bg-white p-8 text-center">
            <h2 className="font-display text-lg font-bold text-ink">Game over!</h2>
            <p className="mt-2 text-3xl font-bold text-primary">{score}</p>
            <p className="text-xs text-muted">states found</p>
            <button
              onClick={startGame}
              className="mt-4 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Play again
            </button>
          </div>
        )}

        {phase === "playing" && (
          <>
            <div className="mt-4 flex items-center justify-between rounded-lg border border-border bg-white p-3">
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
                className={`mt-2 rounded-md p-2 text-center text-sm font-medium ${
                  feedback === "correct" ? "bg-mint text-primary" : "bg-red-50 text-red-700"
                }`}
              >
                {feedback === "correct" ? "Correct!" : `Not quite — that was ${target}`}
              </div>
            )}

            <div className="mt-3 h-105 overflow-hidden rounded-lg border border-border sm:h-120">
              <GameMap target={target} onGuess={handleGuess} />
            </div>
          </>
        )}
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