"use client";

import Link from "next/link";

/** Friendly fallback for any unexpected server error (the details stay in the server terminal). */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const dev = process.env.NODE_ENV !== "production";
  const setup = /does not exist in the current database|DATABASE_URL is not set|DatabaseNotReachable/i.test(error.message);
  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-6">
      <div className="max-w-md rounded-xl border border-border bg-white p-6 text-center">
        <h1 className="font-display text-lg font-bold text-ink">{setup ? "The database isn’t set up yet" : "Something went wrong"}</h1>
        <p className="mt-2 text-sm text-muted">
          {setup ? (
            <>Run <code className="rounded bg-page px-1">npm run db:setup</code> in the project folder (it applies the migrations and loads the data), check <code className="rounded bg-page px-1">DATABASE_URL</code> in your <code className="rounded bg-page px-1">.env</code>, then refresh.</>
          ) : (
            "We couldn’t load this page. Please try again in a moment. (If you run this site yourself, `npm run db:doctor` explains database problems.)"
          )}
        </p>
        {dev && <pre className="mt-3 max-h-40 overflow-auto rounded bg-page p-2 text-left text-xs text-muted">{error.message.slice(0, 600)}</pre>}
        <div className="mt-4 flex justify-center gap-3 text-sm">
          <button onClick={reset} className="rounded-lg bg-primary px-4 py-2 font-semibold text-white">Try again</button>
          <Link href="/" className="rounded-lg border border-border px-4 py-2 font-semibold text-ink">Home</Link>
        </div>
      </div>
    </main>
  );
}
