import Link from "next/link";
import { Section, cardCls } from "./Section";
import { areaTerms, hasHeadquarters, type LgaRow } from "@/lib/state-geography";

/**
 * The list of LGAs (Area Councils in the FCT). The headquarters column appears only when at least one headquarters is on record, so a
 * state whose seats have not been checked yet shows a clean list of names rather than a column of blanks. A row links to its own page
 * only if it has one (`href`); no LGA pages exist yet, so none do.
 */
export default function LocalGovernments({ stateName, displayName, rows, total }: { stateName: string; displayName: string; rows: LgaRow[]; total: number | null }) {
  if (rows.length === 0) return null;
  const t = areaTerms(stateName);
  const showHq = hasHeadquarters(rows);
  const notes = rows.filter((r) => r.note);
  const count = total ?? rows.length;
  return (
    <Section id="lgas" title={`${t.many} in ${displayName}`}
      intro={`${displayName} has ${count} ${t.many}${stateName === "Federal Capital Territory" ? "" : ` (${t.short})`}.${showHq ? " The headquarters is the administrative seat of each one, which is not always its largest town." : ""}`}>
      <div className={`${cardCls} !p-0 overflow-x-auto`}>
        <table className="w-full min-w-[16rem] text-left text-sm">
          <caption className="sr-only">{t.many} of {displayName}{showHq ? " and their headquarters" : ""}</caption>
          <thead className="bg-mint text-xs uppercase tracking-wide text-primary-dark">
            <tr>
              <th scope="col" className="px-4 py-2.5 font-semibold">{t.one}</th>
              {showHq && <th scope="col" className="px-4 py-2.5 font-semibold">Headquarters</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r) => (
              <tr key={r.name}>
                <th scope="row" className="px-4 py-2.5 font-medium text-ink">{r.href ? <Link href={r.href} className="text-primary hover:underline">{r.name}</Link> : r.name}</th>
                {showHq && <td className="px-4 py-2.5 text-body">{r.headquarters ?? <span className="text-muted">Not yet confirmed</span>}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {notes.map((r) => <p key={r.name} className="mt-3 max-w-3xl text-sm leading-relaxed text-body">{r.note}</p>)}
    </Section>
  );
}
