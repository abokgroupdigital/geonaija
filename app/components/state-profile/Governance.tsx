import type { ProfileModel } from "@/lib/state-profile";
import Photo, { PhotoCredit } from "./Photo";
import { Section, User, cardCls } from "./Section";

/** Governor, deputy (when recorded), biography and government bodies. Shows only what the record actually contains. */
export default function Governance({ p, profileText }: { p: ProfileModel; profileText: string | null }) {
  const l = p.leader;
  if (!l && !profileText && p.contact.offices.length === 0) return null;
  return (
    <Section id="governance" title="Governance">
      <div className={`${cardCls} grid gap-5 sm:grid-cols-[160px_1fr]`}>
        {l && (
          <div>
            <Photo photo={l.photo} ratio="portrait" sizes="160px" fallback={<User />} />
            <PhotoCredit photo={l.photo} className="mt-1" />
          </div>
        )}
        <div className="space-y-3 text-sm text-body">
          {l && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{l.roleLabel}</p>
              <p className="font-display text-lg font-bold text-ink">{l.fullName}</p>
              <p className="text-xs text-muted">{[l.party, l.since ? `In office since ${l.since}` : null].filter(Boolean).join(" · ")}</p>
            </div>
          )}
          {l?.deputy && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Deputy Governor</p>
              <p className="font-medium text-ink">{l.deputy}</p>
            </div>
          )}
          {profileText && <p className="leading-relaxed">{profileText}</p>}
          {p.contact.offices.length > 0 && (
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Government institutions</p>
              <ul className="mt-1 list-disc space-y-0.5 pl-4">{p.contact.offices.map((o) => <li key={o}>{o}</li>)}</ul>
            </div>
          )}
        </div>
      </div>
    </Section>
  );
}
