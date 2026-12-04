import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import SiteNav from "../../components/geonaija/SiteNav";
import NewsImage from "../NewsImage";
import { formatDate, getPublishedArticle, paragraphs } from "@/lib/news";

export const revalidate = 60;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const a = await getPublishedArticle((await params).slug);
  return a ? { title: `${a.title} · GeoNaija News`, description: a.summary ?? a.content.slice(0, 160) } : { title: "GeoNaija News" };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const a = await getPublishedArticle((await params).slug);
  if (!a) notFound();
  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/news" />
      <article className="mx-auto max-w-3xl px-5 py-8">
        <Link href="/news" className="text-xs font-medium text-muted hover:text-body">← All news</Link>
        <p className="mt-4 text-xs font-medium uppercase tracking-wide text-primary">{a.isBreaking ? "Breaking · " : ""}{a.category}</p>
        <h1 className="mt-1 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">{a.title}</h1>
        <p className="mt-2 text-xs text-muted">{formatDate(a.publishedAt)} · {a.source || "GeoNaija Desk"}</p>
        {a.imageUrl && (
          <figure className="mt-5">
            <NewsImage src={a.imageUrl} alt="" className="max-h-96 w-full rounded-xl object-cover" />
            {a.imageCredit && <figcaption className="mt-1 text-[10px] text-muted">Photo: {a.imageCredit}</figcaption>}
          </figure>
        )}
        <div className="mt-6 space-y-4 text-[15px] leading-relaxed text-body">{paragraphs(a.content).map((p, i) => <p key={i}>{p}</p>)}</div>
        {a.sourceUrl && <p className="mt-6 text-xs text-muted">Source: <a href={a.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-primary underline">{a.source || a.sourceUrl}</a></p>}
      </article>
    </main>
  );
}
