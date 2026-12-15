import BrandMark from "@/app/components/geonaija/BrandMark";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";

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
      <main className="mx-auto max-w-6xl p-4 sm:p-6">{children}</main>
    </div>
  );
}
