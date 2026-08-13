"use client";

import Link from "next/link";

// Use the app-local components directory for the shared navigation.
import SiteNav from "../components/geonaija/SiteNav";

const ALL_LEVELS = ["JSS1", "JSS2", "JSS3", "SS1", "SS2", "SS3"];

type SubjectEntry = { subject: string; level: string; count: number };

function SiteFooter() {
  return (
    <footer className="border-t border-border bg-white">
      <div className="mx-auto flex max-w-4xl flex-col gap-2 px-5 py-6 text-sm text-muted sm:px-10">
        <p className="font-display text-sm font-semibold uppercase tracking-wide text-primary">Geonaija</p>
        <p>Learn with curriculum-aligned Nigerian lesson content.</p>
      </div>
    </footer>
  );
}

export default function LearnClient({ subjects }: { subjects: SubjectEntry[] }) {
  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/learn" />
      <div className="mx-auto max-w-4xl p-5 sm:p-10">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">Learn</h1>
        <p className="mt-2 text-sm text-muted">
          Real NERDC curriculum content — Geography, Citizenship, and Nigerian History, mapped to actual class levels and terms.
        </p>

        <div className="mt-6 flex flex-col gap-6">
          {ALL_LEVELS.map((level) => {
            const levelSubjects = subjects.filter((s) => s.level === level);
            return (
              <div key={level}>
                <h2 className="font-display text-sm font-semibold uppercase tracking-wide text-primary">{level}</h2>
                {levelSubjects.length === 0 ? (
                  <p className="mt-2 text-sm text-muted">Coming soon.</p>
                ) : (
                  <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {levelSubjects.map((s) => (
                      <Link
                        key={s.subject}
                        href={`/learn/${level}/${encodeURIComponent(s.subject)}`}
                        className="rounded-lg border border-border bg-white p-4 hover:border-primary"
                      >
                        <div className="font-display text-sm font-semibold text-ink">{s.subject}</div>
                        <div className="mt-1 text-xs text-muted">{s.count} topics</div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      <SiteFooter />
    </main>
  );
}