export const metadata = { title: "Offline" };
export default function Offline() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page p-6 text-center">
      <div>
        <h1 className="font-display text-xl font-bold text-ink">You’re offline</h1>
        <p className="mt-2 text-sm text-muted">Pages you visited before are still available. Reconnect to use GeoNaija SI and live data.</p>
      </div>
    </main>
  );
}
