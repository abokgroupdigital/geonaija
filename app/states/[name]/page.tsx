import Link from "next/link";
import { getStateDetailsByName } from "../../actions";
import StateProfileClient from "./StateProfileClient";

export default async function StateProfilePage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  const state = await getStateDetailsByName(decodeURIComponent(name));

  if (!state) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-6 text-center">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">
            No profile yet for {decodeURIComponent(name)}
          </h1>
          <p className="mt-2 text-sm text-muted">More states are being added zone by zone.</p>
          <Link href="/states" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
            ← Back to all states
          </Link>
        </div>
      </main>
    );
  }

  return <StateProfileClient state={state} />;
}