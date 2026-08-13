"use client";

import Link from "next/link";

type Topic = { id: string; term: string; week: string; title: string; content: string; source: string };

function SiteNav({ active }: { active?: string }) {
  return (
    <nav aria-label="Site navigation" className="border-b border-border bg-white">
      <div className="mx-auto flex max-w-3xl items-center gap-2 px-5 py-3 text-sm font-medium text-ink">
        <Link href="/" className="text-primary">
          GeonAija
        </Link>
        <span className="text-muted">/</span>
        <Link href="/learn" className={active === "/learn" ? "text-primary" : "text-muted"}>
          Learn
        </Link>
      </div>
    </nav>
  );
}

function SiteFooter() {
  return (
    <footer className="mt-8 border-t border-border bg-white">
      <div className="mx-auto max-w-3xl px-5 py-6 text-center text-xs text-muted">© 2025 GeonAija</div>
    </footer>
  );
}

const TERM_LABELS: Record<string, string> = { FIRST: "First Term", SECOND: "Second Term", THIRD: "Third Term" };

export default function TopicListClient({ level, subject, topics }: { level: string; subject: string; topics: Topic[] }) {
  const terms = ["FIRST", "SECOND", "THIRD"];

  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/learn" />
      <div className="mx-auto max-w-3xl p-5 sm:p-8">
        <Link href="/learn" className="text-xs font-medium text-muted hover:text-primary">← Back to Learn</Link>
        <p className="mt-2 text-xs font-medium uppercase tracking-wide text-primary">{level}</p>
        <h1 className="font-display text-2xl font-bold text-ink">{subject}</h1>

        {terms.map((term) => {
          const termTopics = topics.filter((t) => t.term === term);
          if (termTopics.length === 0) return null;
          return (
            <div key={term} className="mt-6">
              <h2 className="border-b border-border pb-1 text-sm font-semibold text-primary">{TERM_LABELS[term]}</h2>
              <div className="mt-3 flex flex-col gap-3">
                {termTopics.map((t) => (
                  <div key={t.id} className="rounded-lg border border-border bg-white p-4">
                    <span className="text-[10px] font-medium uppercase tracking-wide text-muted">Week {t.week}</span>
                    <h3 className="mt-1 font-display text-sm font-semibold text-ink">{t.title}</h3>
                    <p className="mt-1 text-sm text-body">{t.content}</p>
                    <p className="mt-2 text-[10px] text-faint">Source: {t.source}</p>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <SiteFooter />
    </main>
  );
}