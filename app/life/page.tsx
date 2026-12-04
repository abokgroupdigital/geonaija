import prisma from "@/lib/prisma";
import SiteNav from "@/app/components/geonaija/SiteNav";
import SiteFooter from "@/app/components/geonaija/SiteFooter";

export const metadata = { title: "GeoNaija Life — local businesses & services", description: "Verified local businesses and services across Nigeria." };
export const revalidate = 600;

export default async function LifePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  const term = q?.trim().slice(0, 60);
  const businesses = await prisma.business
    .findMany({
      where: term ? { OR: [{ name: { contains: term, mode: "insensitive" } }, { category: { contains: term, mode: "insensitive" } }] } : undefined,
      orderBy: [{ verified: "desc" }, { name: "asc" }],
      take: 60,
    })
    .catch(() => []);
  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/life" />
      <div className="mx-auto max-w-5xl p-5">
        <h1 className="font-display text-2xl font-bold text-ink">GeoNaija Life</h1>
        <p className="mt-1 text-sm text-muted">Local businesses and services. Only listings marked Verified have been checked by GeoNaija.</p>
        <form className="mt-4"><input name="q" defaultValue={term} placeholder="Search by name or category" className="w-full rounded-xl border border-border bg-white px-4 py-2.5 text-sm" /></form>
        {businesses.length === 0 ? (
          <p className="mt-6 text-sm text-muted">No listings yet. Businesses will appear here once they are added and reviewed.</p>
        ) : (
          <ul className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {businesses.map((b) => (
              <li key={b.id} className="rounded-xl border border-border bg-white p-4">
                <div className="flex items-center justify-between text-xs"><span className="rounded-md bg-mint px-2 py-0.5 text-primary">{b.category}</span>{b.verified && <span className="text-primary">✓ Verified</span>}</div>
                <h2 className="mt-2 font-semibold text-ink">{b.name}</h2>
                <p className="mt-1 text-sm text-muted">{b.description}</p>
              </li>
            ))}
          </ul>
        )}
      </div>
      <SiteFooter />
    </main>
  );
}
