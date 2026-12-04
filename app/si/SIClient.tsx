"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Send, Sparkles } from "lucide-react";

export default function SIClient() {
  const [query, setQuery] = useState("");
  const [answer, setAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function askSI(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!query.trim() || loading) return;

    setLoading(true);
    setAnswer("");
    setError("");

    try {
      const response = await fetch("/api/si/search", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ query }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to contact GeoNaija SI.");
      }

      setAnswer(data.answer ?? JSON.stringify(data, null, 2));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F8FAF8] px-5 py-10">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="inline-flex items-center gap-2 text-sm">
          <ArrowLeft size={17} />
          Back to GeoNaija
        </Link>

        <section className="mt-16 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-green-100 text-green-700">
            <Sparkles size={30} />
          </div>

          <h1 className="mt-5 text-4xl font-bold text-green-900">
            GeoNaija SI
          </h1>

          <p className="mt-3 text-gray-600">
            Nigerian Intelligence. Knowledge. Research. Discovery.
          </p>
        </section>

        <form onSubmit={askSI} className="mt-12">
          <div className="flex items-center gap-2 rounded-2xl border bg-white p-3 shadow-sm">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask GeoNaija SI anything..."
              className="min-w-0 flex-1 bg-transparent p-3 text-gray-900 outline-none"
            />

            <button
              type="submit"
              disabled={loading || !query.trim()}
              className="rounded-xl bg-green-700 p-3 text-white disabled:opacity-50"
            >
              <Send size={20} />
            </button>
          </div>
        </form>

        {loading && (
          <p className="mt-6 text-center text-gray-500">
            GeoNaija SI is processing your question...
          </p>
        )}

        {error && (
          <div className="mt-6 rounded-xl bg-red-50 p-4 text-red-700">
            {error}
          </div>
        )}

        {answer && (
          <section className="mt-8 rounded-2xl border bg-white p-6 shadow-sm">
            <h2 className="mb-4 font-bold text-green-800">
              GeoNaija SI
            </h2>

            <div className="whitespace-pre-wrap leading-7 text-gray-800">
              {answer}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}