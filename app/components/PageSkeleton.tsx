/** Neutral content skeleton shown while a dynamic route streams in. Uses the GeoNaija page tokens; no animation beyond a subtle pulse (disabled for reduced-motion users). */
export default function PageSkeleton({ label, rows = 6 }: { label: string; rows?: number }) {
  return (
    <main className="min-h-screen bg-page" aria-busy="true">
      <span className="sr-only" role="status">Loading {label}…</span>
      <div className="h-11 bg-primary" aria-hidden />
      <div className="mx-auto max-w-5xl px-5 py-10 sm:px-8" aria-hidden>
        <div className="h-8 w-2/5 rounded bg-border motion-safe:animate-pulse" />
        <div className="mt-3 h-4 w-3/5 rounded bg-border-soft motion-safe:animate-pulse" />
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className="h-28 rounded-lg border border-border bg-white motion-safe:animate-pulse" />
          ))}
        </div>
      </div>
    </main>
  );
}
