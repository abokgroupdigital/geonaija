"use client";

import { useState } from "react";
import Link from "next/link";
import { getQuizQuestions, type QuizQuestion } from "../../actions";
import SiteNav from "../../components/geonaija/SiteNav";
import SiteFooter from "../../components/geonaija/SiteFooter";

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
      <SiteNav active="/games" />

      <div className="mx-auto max-w-xl p-4 sm:p-8">
        <div className="mb-4 flex items-center justify-between">
          <h1 className="font-display text-lg font-bold text-ink">State Quiz</h1>
          <Link href="/games" className="text-xs font-medium text-muted hover:text-primary">
            ← Back to Games
          </Link>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-muted">Loading a fresh set…</p>
        ) : finished ? (
          <div className="rounded-xl border border-border bg-white p-6 text-center shadow-sm">
            <h2 className="font-display text-xl font-bold text-ink">Quiz complete!</h2>
            <p className="mt-2 text-3xl font-bold text-primary">{score} / {questions.length}</p>
            <p className="mt-1 text-sm text-muted">
              {score === questions.length
                ? "Perfect score!"
                : "Every question here was pulled straight from our real, verified state data."}
            </p>
            <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <button
                onClick={handleRestart}
                className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Play again
              </button>
              <Link
                href="/games"
                className="rounded-lg border border-primary px-5 py-2.5 text-sm font-semibold text-primary hover:bg-mint"
              >
                Back to Games
              </Link>
            </div>
          </div>
        ) : (
          <div className="rounded-xl border border-border bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-mint px-2.5 py-1 text-[10px] font-medium text-primary">
                {current.category}
              </span>
              <span className="text-xs text-muted">
                Question {index + 1} of {questions.length} · Score: {score}
              </span>
            </div>

            <h2 className="mt-4 font-display text-lg font-semibold leading-snug text-ink">{current.question}</h2>

            <div className="mt-5 flex flex-col gap-2.5">
              {current.options.map((opt) => {
                const isCorrect = opt === current.correctAnswer;
                const isSelected = opt === selected;
                let style = "border-border bg-white text-body hover:border-primary hover:bg-mint/40";
                if (selected) {
                  if (isCorrect) style = "border-primary bg-mint text-primary font-medium";
                  else if (isSelected) style = "border-red-300 bg-red-50 text-red-700";
                }
                return (
                  <button
                    key={opt}
                    onClick={() => handleAnswer(opt)}
                    disabled={!!selected}
                    className={`rounded-lg border px-4 py-3 text-left text-sm transition-colors ${style}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>

            {selected && (
              <div className="mt-4 rounded-lg bg-page p-3 text-xs leading-relaxed text-body">
                <span className={`mr-1.5 font-semibold ${selected === current.correctAnswer ? "text-primary" : "text-red-600"}`}>
                  {selected === current.correctAnswer ? "Correct!" : "Not quite —"}
                </span>
                {current.explanation}
              </div>
            )}

            {selected && (
              <button
                onClick={handleNext}
                className="mt-4 w-full rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                {index + 1 >= questions.length ? "See results" : "Next Question"}
              </button>
            )}
          </div>
        )}
      </div>

      <SiteFooter />
    </main>
  );
}