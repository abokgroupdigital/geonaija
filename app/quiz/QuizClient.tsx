"use client";

import { useState } from "react";
import Link from "next/link";
import { getQuizQuestions, type QuizQuestion } from "../actions";

export default function QuizClient({ initialQuestions }: { initialQuestions: QuizQuestion[] }) {
  const [questions, setQuestions] = useState(initialQuestions);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);

  const current = questions[index];

  function handleAnswer(option: string) {
    if (selected) return;
    setSelected(option);
    if (option === current.correctAnswer) setScore((s) => s + 1);
  }

  function handleNext() {
    if (index + 1 >= questions.length) {
      setFinished(true);
    } else {
      setIndex((i) => i + 1);
      setSelected(null);
    }
  }

  async function handleRestart() {
    setLoading(true);
    const fresh = await getQuizQuestions(10);
    setQuestions(fresh);
    setIndex(0);
    setSelected(null);
    setScore(0);
    setFinished(false);
    setLoading(false);
  }

  if (questions.length === 0) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-6 text-center">
        <p className="text-sm text-muted">Not enough state data yet to build a quiz — check back soon.</p>
      </main>
    );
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
          <Link href="/compare" className="text-xs font-medium text-white/70 hover:text-white">Compare</Link>
          <Link href="/quiz" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">Quiz</Link>
          <Link href="/game" className="text-xs font-medium text-white/70 hover:text-white">Game</Link>
        </div>
      </nav>

      <div className="mx-auto max-w-xl p-5 sm:p-8">
        {loading ? (
          <p className="p-8 text-center text-sm text-muted">Loading a fresh set…</p>
        ) : finished ? (
          <div className="rounded-lg border border-border bg-white p-6 text-center">
            <h1 className="font-display text-xl font-bold text-ink">Quiz complete!</h1>
            <p className="mt-2 text-3xl font-bold text-primary">{score} / {questions.length}</p>
            <p className="mt-1 text-sm text-muted">
              {score === questions.length
                ? "Perfect score!"
                : "Every question here was pulled straight from our real, verified state data."}
            </p>
            <button
              onClick={handleRestart}
              className="mt-4 rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Play again
            </button>
          </div>
        ) : (
          <div className="rounded-lg border border-border bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-mint px-2 py-0.5 text-[10px] font-medium text-primary">
                {current.category}
              </span>
              <span className="text-xs text-muted">
                Question {index + 1} of {questions.length} · Score: {score}
              </span>
            </div>

            <h2 className="mt-3 font-display text-lg font-semibold text-ink">{current.question}</h2>

            <div className="mt-4 flex flex-col gap-2">
              {current.options.map((opt) => {
                const isCorrect = opt === current.correctAnswer;
                const isSelected = opt === selected;
                let style = "border-border bg-white text-body hover:border-primary";
                if (selected) {
                  if (isCorrect) style = "border-primary bg-mint text-primary font-medium";
                  else if (isSelected) style = "border-red-300 bg-red-50 text-red-700";
                }
                return (
                  <button
                    key={opt}
                    onClick={() => handleAnswer(opt)}
                    disabled={!!selected}
                    className={`rounded-md border px-4 py-2.5 text-left text-sm transition-colors ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selected && <div className="mt-4 rounded-md bg-page p-3 text-xs text-body">{current.explanation}</div>}

            {selected && (
              <button
                onClick={handleNext}
                className="mt-4 w-full rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                {index + 1 >= questions.length ? "See results" : "Next question"}
              </button>
            )}
          </div>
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