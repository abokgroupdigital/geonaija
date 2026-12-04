'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'

interface Question {
  id: string
  question: string
  options: string // JSON string array
  correctAnswer: string
  difficulty: string
}

export default function QuizPage() {
  const [questions, setQuestions] = useState<Question[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [selectedOption, setSelectedOption] = useState<string | null>(null)
  const [score, setScore] = useState(0)
  const [isSubmitted, setIsSubmitted] = useState(false)
  const [isFinished, setIsFinished] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchQuestions() {
      try {
        const res = await fetch('/api/quiz')
        const data = await res.json()
        if (Array.isArray(data)) setQuestions(data)
      } catch (err) {
        console.error('Error loading quiz:', err)
      } finally {
        setLoading(false)
      }
    }
    fetchQuestions()
  }, [])

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center">
        <p className="text-emerald-400 font-medium animate-pulse">Loading Quiz Questions...</p>
      </main>
    )
  }

  if (questions.length === 0) {
    return (
      <main className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6">
        <h2 className="text-2xl font-bold mb-4">No Questions Available</h2>
        <Link href="/" className="text-emerald-400 underline">Return Home</Link>
      </main>
    )
  }

  const currentQ = questions[currentIndex]
  const options: string[] = JSON.parse(currentQ.options)

  const handleSelect = (option: string) => {
    if (isSubmitted) return
    setSelectedOption(option)
  }

  const handleSubmit = () => {
    if (!selectedOption) return
    setIsSubmitted(true)
    if (selectedOption === currentQ.correctAnswer) {
      setScore((prev) => prev + 1)
    }
  }

  const handleNext = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1)
      setSelectedOption(null)
      setIsSubmitted(false)
    } else {
      setIsFinished(true)
    }
  }

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 p-6 md:p-12 flex items-center justify-center">
      <div className="w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8 shadow-2xl">
        {!isFinished ? (
          <div>
            <div className="flex justify-between items-center mb-6 border-b border-slate-800 pb-4">
              <span className="text-xs uppercase font-bold text-slate-500">
                Question {currentIndex + 1} of {questions.length}
              </span>
              <span className="text-xs font-semibold bg-emerald-950 text-emerald-400 border border-emerald-800 px-3 py-1 rounded-full uppercase">
                {currentQ.difficulty}
              </span>
            </div>

            <h2 className="text-xl font-bold text-slate-100 mb-6">
              {currentQ.question}
            </h2>

            <div className="space-y-3 mb-8">
              {options.map((option) => {
                const isSelected = selectedOption === option
                const isCorrect = option === currentQ.correctAnswer

                let btnStyle = 'bg-slate-950 border-slate-800 hover:border-slate-700 text-slate-300'
                if (isSelected) btnStyle = 'bg-slate-800 border-emerald-500 text-white'
                if (isSubmitted) {
                  if (isCorrect) btnStyle = 'bg-emerald-950/80 border-emerald-500 text-emerald-200'
                  else if (isSelected) btnStyle = 'bg-rose-950/80 border-rose-500 text-rose-200'
                }

                return (
                  <button
                    key={option}
                    onClick={() => handleSelect(option)}
                    disabled={isSubmitted}
                    className={`w-full text-left p-4 rounded-xl border text-sm font-medium transition-all ${btnStyle}`}
                  >
                    {option}
                  </button>
                )
              })}
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-slate-800">
              <Link href="/" className="text-xs text-slate-500 hover:text-slate-300">
                ? Back to Map
              </Link>

              {!isSubmitted ? (
                <button
                  onClick={handleSubmit}
                  disabled={!selectedOption}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-semibold py-2 px-6 rounded-xl text-sm transition-all"
                >
                  Submit Answer
                </button>
              ) : (
                <button
                  onClick={handleNext}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2 px-6 rounded-xl text-sm transition-all"
                >
                  {currentIndex + 1 < questions.length ? 'Next Question ?' : 'See Results'}
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-6">
            <h2 className="text-3xl font-extrabold text-emerald-400 mb-2">Quiz Completed!</h2>
            <p className="text-slate-400 text-sm mb-6">Here is how you performed:</p>

            <div className="bg-slate-950 p-6 rounded-xl border border-slate-800 mb-8 max-w-xs mx-auto">
              <span className="text-xs font-bold text-slate-500 uppercase">Final Score</span>
              <p className="text-4xl font-black text-slate-100 mt-1">
                {score} / {questions.length}
              </p>
            </div>

            <div className="flex gap-4 justify-center">
              <button
                onClick={() => {
                  setCurrentIndex(0)
                  setScore(0)
                  setSelectedOption(null)
                  setIsSubmitted(false)
                  setIsFinished(false)
                }}
                className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-5 rounded-xl text-sm transition-all"
              >
                Try Again
              </button>
              <Link
                href="/"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 px-5 rounded-xl text-sm transition-all"
              >
                Return to Map
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}
