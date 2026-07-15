import type { getStateDetails } from "../actions";

type StateData = Awaited<ReturnType<typeof getStateDetails>>;

function titleCase(s: string) {
  return s
    .toLowerCase()
    .split("_")
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-mono text-[10px] uppercase tracking-widest text-line">{label}</p>
      <p className="font-mono text-sm text-parchment">{value}</p>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-t border-line/30 pt-4">
      <h3 className="font-mono text-xs uppercase tracking-widest text-state-hover">{title}</h3>
      <div className="mt-2 space-y-2 text-sm leading-relaxed text-parchment/90">{children}</div>
    </div>
  );
}

export default function StateDetails({
  selectedName,
  state,
  loading,
}: {
  selectedName: string | null;
  state: StateData | null;
  loading: boolean;
}) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-16 font-mono text-sm text-parchment/60 sm:h-full sm:py-0">
        Loading {selectedName}…
      </div>
    );
  }

  if (!selectedName) {
    return (
      <div className="flex items-center justify-center px-6 py-16 text-center font-mono text-sm text-parchment/50 sm:h-full sm:py-0">
        Click any state on the map to see its profile.
      </div>
    );
  }

  if (!state) {
    return (
      <div className="flex items-center justify-center px-6 py-16 text-center font-mono text-sm text-parchment/50 sm:h-full sm:py-0">
        No data yet for {selectedName} — Lagos and Kano are fully populated so far, more states are coming.
      </div>
    );
  }

  return (
    <div className="space-y-5 p-5 sm:h-full sm:overflow-y-auto">
      <div>
        <p className="font-mono text-xs uppercase tracking-widest text-line">
          {titleCase(state.geopoliticalZone)} · Capital: {state.capital}
        </p>
        <h2 className="font-display text-2xl font-semibold text-parchment">{state.name}</h2>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Population" value={state.population.toLocaleString()} />
        <Stat label="Land area" value={`${state.landAreaKm2.toLocaleString()} km²`} />
        <Stat label="Created" value={state.dateCreated} />
      </div>

      {state.governorName && (
        <Section title="Governance">
          <p className="font-medium text-parchment">{state.governorName}</p>
          {state.governorProfile && <p>{state.governorProfile}</p>}
        </Section>
      )}

      {state.history && <Section title="History">{state.history}</Section>}

      {state.resources.length > 0 && (
        <Section title="Resources">
          <div className="space-y-3">
            {state.resources.map((r) => (
              <div key={r.id}>
                <p className="font-medium text-parchment">
                  {r.name}{" "}
                  <span className="font-mono text-[10px] uppercase text-state-hover">
                    {titleCase(r.type)}
                  </span>
                </p>
                {r.description && <p>{r.description}</p>}
                {r.economicImportance && <p className="text-parchment/70">{r.economicImportance}</p>}
              </div>
            ))}
          </div>
        </Section>
      )}

      {state.tourismOverview && (
        <Section title="Tourism">
          <p>{state.tourismOverview}</p>
          {state.touristAttractions.length > 0 && (
            <ul className="list-disc space-y-1 pl-4">
              {state.touristAttractions.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ul>
          )}
        </Section>
      )}

      {state.agricultureOverview && (
        <Section title="Agriculture">
          <p>{state.agricultureOverview}</p>
          {state.mainCrops.length > 0 && <p className="text-parchment/70">{state.mainCrops.join(" · ")}</p>}
        </Section>
      )}

      {state.investmentOverview && (
        <Section title="Investment">
          <p>{state.investmentOverview}</p>
          {state.keySectors.length > 0 && <p className="text-parchment/70">{state.keySectors.join(" · ")}</p>}
        </Section>
      )}

      {state.infrastructureOverview && <Section title="Infrastructure">{state.infrastructureOverview}</Section>}

      {state.notableInstitutions.length > 0 && (
        <Section title="Education">
          <p>{state.notableInstitutions.join(" · ")}</p>
        </Section>
      )}

      {state.contactAddress && <Section title="Government contact">{state.contactAddress}</Section>}
    </div>
  );
}