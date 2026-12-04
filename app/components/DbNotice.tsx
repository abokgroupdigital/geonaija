import Link from "next/link";
import { DB_ADVICE, type DbIssue } from "@/lib/db-health";

/** Shown instead of a crash when the database isn't ready. */
export default function DbNotice({ issue }: { issue: Exclude<DbIssue, "NONE"> }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-page px-6 text-center">
      <div className="max-w-md rounded-xl border border-border bg-white p-6">
        <h1 className="font-display text-lg font-bold text-ink">{issue === "MISSING_TABLES" ? "The database isn’t set up yet" : "GeoNaija can’t use its database right now"}</h1>
        <p className="mt-2 text-sm text-muted">{DB_ADVICE[issue]}</p>
        <p className="mt-3 text-xs text-muted">Not sure what’s wrong? Run <code className="rounded bg-page px-1">npm run db:doctor</code> in the project folder for a plain-English diagnosis.</p>
        <Link href="/" className="mt-4 inline-block text-sm font-medium text-primary hover:underline">← Back home</Link>
      </div>
    </main>
  );
}
