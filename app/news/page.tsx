import Link from "next/link";
import { getStatesLiteCached } from "@/lib/public-data";
import SiteNav from "../components/geonaija/SiteNav";
import NewsImage from "./NewsImage";
import { getPublishedNews, formatDate } from "@/lib/news";
import { NEWS_CATEGORIES } from "@/lib/content";

export const revalidate = 60;
export const metadata = { title: "GeoNaija News", description: "Updates, governance reports and stories from across Nigeria's 36 states and the FCT." };

export default async function NewsPage({ searchParams }: { searchParams: Promise<{ category?: string; state?: string }> }) {
  const sp = await searchParams;
  const category = (NEWS_CATEGORIES as readonly string[]).includes(sp.category ?? "") ? sp.category : undefined;
  const states = await getStatesLiteCached().catch(() => []);
  const stateId = states.find((s) => s.id === sp.state)?.id;
  const { articles, ok } = await getPublishedNews({ category, stateId });
  const breaking = articles.filter((a) => a.isBreaking);
  const chip = (href: string, label: string, on: boolean) => (
    <Link key={label} href={href} className={`rounded-full border px-3 py-1 text-xs font-medium ${on ? "border-primary bg-primary text-white" : "border-border bg-white text-muted hover:text-ink"}`}>{label}</Link>
  );
  const q = (c?: string) => { const p = new URLSearchParams(); if (c) p.set("category", c); if (stateId) p.set("state", stateId); const s = p.toString(); return `/news${s ? `?${s}` : ""}`; };

  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/news" />
      <div className="mx-auto max-w-5xl px-5 py-8">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">GeoNaija News</h1>
        <p className="mt-1 text-sm text-muted">Updates, governance reports and stories from across the 36 states and the FCT.</p>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {chip(q(), "All", !category)}
          {NEWS_CATEGORIES.map((c) => chip(q(c), c, category === c))}
        </div>
        <form method="get" className="mt-3 flex items-center gap-2 text-xs">
          {category && <input type="hidden" name="category" value={category} />}
          <label htmlFor="state" className="text-muted">State</label>
          <select id="state" name="state" defaultValue={stateId ?? ""} className="h-8 rounded-md border border-border bg-white px-2">
            <option value="">All states</option>
            {states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <button className="h-8 rounded-md border border-border bg-white px-3 font-medium text-ink">Filter</button>
        </form>

        {breaking.length > 0 && (
          <section aria-label="Breaking news" className="mt-6 rounded-xl bg-red-700 p-4 text-white">
            <h2 className="text-xs font-bold uppercase tracking-wider">Breaking</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
              {breaking.map((a) => (
                <li key={a.id}><Link href={`/news/${a.slug}`} className="block rounded-lg bg-red-800/60 p-3 hover:bg-red-800"><span className="text-[11px] text-red-200">{a.category}</span><span className="block font-semibold">{a.title}</span></Link></li>
              ))}
            </ul>
          </section>
        )}

        {articles.length === 0 ? (
          <p className="mt-10 rounded-xl border border-border bg-white p-6 text-center text-sm text-muted">{ok ? "No stories published yet — check back soon." : "News is not available right now."}</p>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => (
              <article key={a.id} className="flex flex-col overflow-hidden rounded-xl border border-border bg-white">
                {a.imageUrl && <NewsImage src={a.imageUrl} alt="" className="h-40 w-full object-cover" />}
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span className="rounded-full bg-mint px-2 py-0.5 font-medium text-primary">{a.isPinned ? "📌 " : ""}{a.category}</span>
                    <time>{formatDate(a.publishedAt)}</time>
                  </div>
                  <h2 className="mt-2 font-display text-lg font-bold leading-snug text-ink"><Link href={`/news/${a.slug}`} className="hover:text-primary">{a.title}</Link></h2>
                  <p className="mt-2 line-clamp-3 text-sm text-body">{a.summary || a.content.slice(0, 140)}</p>
                  <div className="mt-auto flex items-center justify-between pt-3 text-[11px] text-muted">
                    <span>{a.source || "GeoNaija Desk"}</span>
                    <Link href={`/news/${a.slug}`} className="font-semibold text-primary">Read →</Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
