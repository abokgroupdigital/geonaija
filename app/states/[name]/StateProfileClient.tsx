"use client";

import Image from "next/image";
import { useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import type { getStateDetailsByName } from "../actions";

type StateData = NonNullable<Awaited<ReturnType<typeof getStateDetailsByName>>> & {
  governorPhotoUrl?: string | null;
  resources: Array<
    NonNullable<Awaited<ReturnType<typeof getStateDetailsByName>>>["resources"][number] & {
      imageUrl?: string | null;
    }
  >;
};

function titleCase(s: string) {
  return s.toLowerCase().split("_").map((w) => w[0].toUpperCase() + w.slice(1)).join(" ");
}

export default function StateProfileClient({ state }: { state: StateData }) {
  const [historyExpanded, setHistoryExpanded] = useState(false);

  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Home</Link>
          <Link href="/states" className="text-xs font-medium text-white/70 hover:text-white">States</Link>
          <Link href="/resources" className="text-xs font-medium text-white/70 hover:text-white">Resources</Link>
          <Link href="/compare" className="text-xs font-medium text-white/70 hover:text-white">Compare</Link>
        </div>
      </nav>

      <div className="border-b border-border bg-white px-5 py-3.5 sm:px-8">
        <Link href="/states" className="text-xs font-medium text-muted hover:text-body">← All states</Link>
      </div>

      <div className="mx-auto max-w-3xl p-5 sm:p-8">
        <div className="flex items-start gap-4">
          {state.governorPhotoUrl ? (
            <Image
              src={state.governorPhotoUrl}
              alt={state.governorName ?? "Governor"}
              width={64}
              height={64}
              unoptimized
              className="h-16 w-16 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-mint text-2xl text-primary">
              👤
            </div>
          )}
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              {titleCase(state.geopoliticalZone)} · Capital: {state.capital}
            </p>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">{state.name} State</h1>
            {state.governorName && (
              <p className="mt-0.5 text-sm text-body">
                Governor: <span className="font-medium">{state.governorName}</span>
              </p>
            )}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-3 rounded-lg border border-border bg-white p-4">
          <Stat label="Population" value={state.population.toLocaleString()} />
          <Stat label="Land area" value={`${state.landAreaKm2.toLocaleString()} km²`} />
          <Stat label="Created" value={state.dateCreated} />
        </div>

        {state.governorProfile && (
          <Section title="Governance">
            <p>{state.governorProfile}</p>
          </Section>
        )}

        {state.history && (
          <Section title="History">
            <p className={historyExpanded ? "" : "line-clamp-4"}>{state.history}</p>
            <button onClick={() => setHistoryExpanded((v) => !v)} className="mt-1 text-xs font-medium text-primary hover:underline">
              {historyExpanded ? "Show less" : "Read more"}
            </button>
          </Section>
        )}

        {state.resources.length > 0 && (
          <Section title="Resources">
            <div className="grid gap-3 sm:grid-cols-2">
              {state.resources.map((r: StateData["resources"][number]) => (
                <div key={r.id} className="flex gap-2 rounded-md border border-border p-3">
                  {r.imageUrl ? (
                    <Image
                      src={r.imageUrl}
                      alt={r.name}
                      width={40}
                      height={40}
                      unoptimized
                      className="h-10 w-10 shrink-0 rounded object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded bg-mint text-lg">
                      {r.type === "MINERAL" ? "⛏️" : "🌾"}
                    </span>
                  )}
                  <div>
                    <p className="text-sm font-medium text-ink">{r.name}</p>
                    {r.description && <p className="mt-0.5 text-xs text-muted">{r.description}</p>}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {state.tourismOverview && (
          <Section title="Tourism">
            <p>{state.tourismOverview}</p>
            {state.touristAttractions.length > 0 && (
              <ul className="mt-1 list-disc space-y-0.5 pl-4">
                {state.touristAttractions.map((a) => <li key={a}>{a}</li>)}
              </ul>
            )}
          </Section>
        )}

        {state.agricultureOverview && (
          <Section title="Agriculture">
            <p>{state.agricultureOverview}</p>
            {state.mainCrops.length > 0 && <p className="mt-1 text-muted">{state.mainCrops.join(" · ")}</p>}
          </Section>
        )}

        {state.investmentOverview && (
          <Section title="Investment">
            <p>{state.investmentOverview}</p>
            {state.keySectors.length > 0 && <p className="mt-1 text-muted">{state.keySectors.join(" · ")}</p>}
          </Section>
        )}

        {state.infrastructureOverview && <Section title="Infrastructure">{state.infrastructureOverview}</Section>}

        {state.notableInstitutions.length > 0 && (
          <Section title="Education"><p>{state.notableInstitutions.join(" · ")}</p></Section>
        )}

        {state.contactAddress && <Section title="Government contact">{state.contactAddress}</Section>}
      </div>
    </main>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <p className="text-[10px] uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-0.5 text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5 border-t border-border pt-4">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-primary">{title}</h2>
      <div className="mt-1.5 space-y-1.5 text-sm leading-relaxed text-body">{children}</div>
    </div>
  );
}