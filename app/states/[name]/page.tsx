import Link from "next/link";
import { getAllStatesLite, getStateDetailsByName } from "../../actions";
import StateProfile from "../../components/state-profile/StateProfile";
import DbNotice from "../../components/DbNotice";
import { classifyDbError } from "@/lib/db-health";

// Incremental static regeneration: each state page is built once, then re-validated in the background
// (and immediately after an admin edit). Names not known at build time are rendered on first visit.
export const revalidate = 300;

export async function generateStaticParams() {
  try {
    return (await getAllStatesLite()).map((s) => ({ name: s.name }));
  } catch {
    return []; // database unavailable at build time: pages are simply rendered on first visit
  }
}

function safeDecode(v: string) {
  try { return decodeURIComponent(v); } catch { return v; }
}

export default async function StateProfilePage({
  params,
}: {
  params: Promise<{ name: string }>;
}) {
  const { name } = await params;
  let state;
  try {
    state = await getStateDetailsByName(safeDecode(name));
  } catch (e) {
    console.error("State profile: database error:", e);
    return <DbNotice issue={classifyDbError(e) as "OTHER"} />;
  }

  if (!state) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-page px-6 text-center">
        <div>
          <h1 className="font-display text-xl font-bold text-ink">
            No profile yet for {safeDecode(name)}
          </h1>
          <p className="mt-2 text-sm text-muted">More states are being added zone by zone.</p>
          <Link href="/states" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">
            ← Back to all states
          </Link>
        </div>
      </main>
    );
  }

  return <StateProfile state={state} />;
}