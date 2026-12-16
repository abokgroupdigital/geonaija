import BrandMark from "@/app/components/geonaija/BrandMark";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { pendingSchemaUpdates } from "@/lib/db-schema-check";

export const dynamic = "force-dynamic";
export const metadata = { title: "GeoNaija Admin", robots: { index: false, follow: false } };

const LINKS = [
  ["/admin", "Overview"],
  ["/admin/reviews", "Reviews"],
  ["/admin/images", "Photos"],
  ["/admin/si-homepage", "SI homepage"],
  ["/admin/states", "States & governors"],
  ["/admin/state-data", "State data"],
  ["/admin/verification", "Verification"],
  ["/admin/places", "Attractions"],
  ["/admin/resources", "Resources"],
  ["/admin/universities", "Universities"],
  ["/admin/schools", "Schools"],
  ["/admin/news", "News"],
  ["/admin/media", "Media library"],
  ["/admin/branding", "Branding"],
  ["/admin/users", "Users & access"],
  ["/admin/updates", "Update cycles"],
  ["/admin/sources", "Sources"],
  ["/admin/versions", "Versions"],
  ["/admin/si", "SI usage"],
  ["/admin/audit", "Audit log"],
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const pending = await pendingSchemaUpdates();
  return (
    <div className="min-h-screen bg-page">
      <header className="border-b border-border bg-white">
        <div className="mx-auto max-w-6xl px-4 py-3">
          <div className="flex items-center justify-between text-sm">
            <Link href="/" className="flex items-center gap-2 font-display font-bold text-primary"><BrandMark size={26} />GeoNaija · Admin</Link>
            <span className="text-xs text-muted">{admin.email}</span>
          </div>
          <nav className="mt-2 flex gap-4 overflow-x-auto whitespace-nowrap text-sm">
            {LINKS.map(([h, l]) => <Link key={h} href={h} className="text-muted hover:text-ink">{l}</Link>)}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl p-4 sm:p-6">
        {pending.length > 0 && (
          <div role="alert" className="mb-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
            <p className="font-display font-bold">The database needs an update before some pages can work</p>
            <p className="mt-1">This version of the site is newer than its database. Missing: {pending.map((p) => p.label).join("; ")}. Until it is updated, pages that read states (States &amp; governors, State data, Content, Verification, Photos) will show &ldquo;Something went wrong&rdquo;.</p>
            <p className="mt-2 font-semibold">To fix it (nothing is deleted or overwritten):</p>
            <ol className="mt-1 list-decimal space-y-0.5 pl-5">
              <li>On your computer, open the project and put your production <code>DATABASE_URL</code> (Supabase <em>session</em> pooler, port 5432) in <code>.env</code>.</li>
              <li>Run <code className="rounded bg-white px-1">npm run db:migrate -- --dry</code> to see what is pending, then <code className="rounded bg-white px-1">npm run db:migrate</code>.</li>
              <li>Run <code className="rounded bg-white px-1">npm run db:enrich</code> to fill in the new state data.</li>
              <li>Reload this page. This notice disappears by itself.</li>
            </ol>
          </div>
        )}
        {children}
      </main>
    </div>
  );
}
