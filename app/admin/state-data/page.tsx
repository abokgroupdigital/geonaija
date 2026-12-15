import Link from "next/link";
import prisma from "@/lib/prisma";
import { Card, Field, btnCls, btnGhostCls, inputCls } from "../_ui";
import { addLgaAction, deleteFaqAction, deleteLgaAction, deleteReferenceAction, saveFaqAction, saveLgasAction, saveReferenceAction, saveStateGeographyAction } from "./actions";
import { areaTerms, generatedFaqs, type GeoRecord } from "@/lib/state-geography";

const day = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
const taCls = `${inputCls} font-mono text-xs`;

export default async function AdminStateData({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state: sel } = await searchParams;
  const states = await prisma.state.findMany({ select: { id: true, name: true, editorialNotes: true, populationBasis: true, _count: { select: { lgas: true } } }, orderBy: { name: "asc" } });
  const pick = states.find((x) => x.id === sel || x.name === sel);
  const s = pick ? await prisma.state.findUnique({ where: { id: pick.id }, include: { lgas: { orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }, faqs: { orderBy: { sortOrder: "asc" } }, references: { orderBy: { sortOrder: "asc" } }, resources: true, places: true } }) : null;
  const t = s ? areaTerms(s.name) : null;
  const generated = s ? generatedFaqs({ ...(s as unknown as GeoRecord), faqs: [] }) : [];
  const pending = states.filter((x) => x.editorialNotes).length;

  return (
    <div className="space-y-4 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">State data: LGAs, population, FAQs &amp; sources</h1>
      <p className="max-w-3xl text-muted">Everything in the lists, tables, FAQ and sources of a state profile. The governor, photographs, tourism and universities are edited under <Link href="/admin/states" className="text-primary hover:underline">States &amp; governors</Link> and <Link href="/admin/places" className="text-primary hover:underline">Attractions</Link>. Changes go live straight away. Only mark something <em>checked</em> after comparing it with the source you name.</p>
      <div className="flex flex-wrap gap-1.5">
        {states.map((x) => (
          <Link key={x.id} href={`/admin/state-data?state=${encodeURIComponent(x.id)}`} className={`rounded-full border px-2.5 py-0.5 text-xs ${s?.id === x.id ? "border-primary bg-primary text-white" : "border-border bg-white text-body hover:border-primary"}`}>
            {x.name}{x.editorialNotes ? " •" : ""}
          </Link>
        ))}
      </div>
      <p className="text-xs text-muted">• = has an editor note (things still to confirm). {pending} of {states.length} profiles have one.</p>

      {!s || !t ? <p className="text-muted">Choose a state above.</p> : (
        <div className="space-y-4" key={s.id}>
          <form action={saveStateGeographyAction} className="space-y-4">
            <input type="hidden" name="stateId" value={s.id} />
            <Card title={`${s.name}: population and land area`}>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Population figure shown on the profile"><input type="number" name="population" required min={1} defaultValue={s.population} className={inputCls} /></Field>
                <Field label="Reference year" hint="The year the count or estimate is for, e.g. 2006"><input type="number" name="populationYear" defaultValue={s.populationYear ?? ""} className={inputCls} /></Field>
                <Field label="What the figure is" hint="Census count, projection or estimate. Never present an old projection as a current count.">
                  <select name="populationBasis" defaultValue={s.populationBasis ?? ""} className={inputCls}><option value="">Not yet confirmed</option><option value="CENSUS">Census count</option><option value="PROJECTION">Projection</option><option value="ESTIMATE">Estimate</option></select>
                </Field>
                <Field label="Source"><input name="populationSource" defaultValue={s.populationSource ?? ""} className={inputCls} placeholder="e.g. National Population Commission, 2006 Population and Housing Census" /></Field>
                <Field label="Source link (https)"><input name="populationSourceUrl" defaultValue={s.populationSourceUrl ?? ""} className={inputCls} /></Field>
                <Field label={`Checked against the source${s.populationVerifiedAt ? ` (last: ${day(s.populationVerifiedAt)})` : " (not yet)"}`}>
                  <select name="populationCheck" defaultValue="keep" className={inputCls}><option value="keep">Leave as is</option><option value="now">I have checked it today</option><option value="clear">Clear the checked date</option></select>
                </Field>
                <Field label="Land area (km²)"><input type="number" step="any" name="landAreaKm2" required min={1} defaultValue={s.landAreaKm2} className={inputCls} /></Field>
                <Field label="Land area source and method"><input name="landAreaSource" defaultValue={s.landAreaSource ?? ""} className={inputCls} /></Field>
                <Field label={`Land area checked${s.landAreaVerifiedAt ? ` (last: ${day(s.landAreaVerifiedAt)})` : " (not yet)"}`}>
                  <select name="landAreaCheck" defaultValue="keep" className={inputCls}><option value="keep">Leave as is</option><option value="now">I have checked it today</option><option value="clear">Clear the checked date</option></select>
                </Field>
              </div>
              <p className="mt-2 text-xs text-muted">Changing the population number clears its checked date unless you mark it checked in the same save.</p>
            </Card>
            <Card title="Major towns and neighbouring states">
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="Major towns (one per line)" hint="Towns people name in daily use. Not the same as LGA headquarters."><textarea name="majorTowns" rows={8} defaultValue={s.majorTowns.join("\n")} className={taCls} /></Field>
                <Field label="Neighbouring states (one per line)" hint="Exact profile names, e.g. Federal Capital Territory. Each becomes a link."><textarea name="neighbouringStates" rows={8} defaultValue={s.neighbouringStates.join("\n")} className={taCls} /></Field>
              </div>
            </Card>
            <Card title="Editor notes (not shown publicly)">
              <Field label="What still needs checking on this profile"><textarea name="editorialNotes" rows={7} defaultValue={s.editorialNotes ?? ""} className={taCls} /></Field>
              <p className="mt-1 text-xs text-muted">Clear this box once everything above has been confirmed.</p>
            </Card>
            <button className={btnCls}>Save population, towns and neighbours</button>
          </form>

          <Card title={`${t.many} (${s.lgas.length} listed; ${s.lgaCount ?? "?"} expected)`}>
            {s.lgas.length === 0 ? <p className="text-muted">None recorded yet. Run <code>npm run db:enrich</code>, or add them below.</p> : (
              <form action={saveLgasAction}>
                <input type="hidden" name="stateId" value={s.id} />
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[40rem] text-left text-xs">
                    <thead className="text-[11px] uppercase tracking-wide text-muted"><tr><th className="py-1 pr-2">{t.one}</th><th className="pr-2">Headquarters (administrative seat)</th><th className="pr-2">Public note</th><th className="pr-2">Shown</th><th className="pr-2">Checked</th><th /></tr></thead>
                    <tbody className="divide-y divide-border">
                      {s.lgas.map((l) => (
                        <tr key={l.id} className="align-top">
                          <td className="py-1.5 pr-2 font-medium text-ink"><input type="hidden" name="id" value={l.id} />{l.name}</td>
                          <td className="pr-2"><input name={`hq_${l.id}`} defaultValue={l.headquarters ?? ""} className={inputCls} /></td>
                          <td className="pr-2"><input name={`note_${l.id}`} defaultValue={l.note ?? ""} className={inputCls} /></td>
                          <td className="pr-2"><input type="checkbox" name={`pub_${l.id}`} defaultChecked={l.isPublished} aria-label={`Show ${l.name} on the profile`} /></td>
                          <td className="pr-2"><input type="checkbox" name={`ver_${l.id}`} defaultChecked={!!l.verifiedAt} aria-label={`${l.name} checked against an official source`} title={l.verifiedAt ? `Checked ${day(l.verifiedAt)}` : "Not yet checked"} /></td>
                          <td><button formAction={deleteLgaAction} name="id" value={l.id} className={btnGhostCls}>Remove</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button className={`${btnCls} mt-3`}>Save {t.short}</button>
              </form>
            )}
            <form action={addLgaAction} className="mt-4 grid gap-2 border-t border-border pt-3 sm:grid-cols-[1fr_1fr_auto]">
              <input type="hidden" name="stateId" value={s.id} />
              <input name="name" required placeholder={`New ${t.one} name`} className={inputCls} />
              <input name="headquarters" placeholder="Headquarters" className={inputCls} />
              <button className={btnGhostCls}>Add</button>
            </form>
          </Card>

          <Card title="Frequently asked questions">
            <p className="mb-3 text-xs text-muted">The profile already answers {generated.length} standard questions from the data above. A question you write here replaces the standard answer to the same question; a new question is added after them.</p>
            <ul className="mb-3 list-disc space-y-0.5 pl-5 text-xs text-body">{generated.map((g) => <li key={g.question}>{g.question}</li>)}</ul>
            {s.faqs.map((f) => (
              <form key={f.id} action={saveFaqAction} className="mb-3 space-y-2 rounded-lg border border-border p-3">
                <input type="hidden" name="stateId" value={s.id} /><input type="hidden" name="id" value={f.id} />
                <input name="question" defaultValue={f.question} className={inputCls} aria-label="Question" />
                <textarea name="answer" rows={3} defaultValue={f.answer} className={inputCls} aria-label="Answer" />
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs">Order <input type="number" name="sortOrder" defaultValue={f.sortOrder} className={`${inputCls} !w-20`} /></label>
                  <label className="text-xs"><input type="checkbox" name="isPublished" defaultChecked={f.isPublished} /> Shown</label>
                  <button className={btnGhostCls}>Save</button><button formAction={deleteFaqAction} name="id" value={f.id} className={btnGhostCls}>Remove</button>
                </div>
              </form>
            ))}
            <form action={saveFaqAction} className="space-y-2 rounded-lg border border-dashed border-border p-3">
              <input type="hidden" name="stateId" value={s.id} /><input type="hidden" name="isPublished" value="on" />
              <input name="question" required placeholder="New question" className={inputCls} aria-label="New question" />
              <textarea name="answer" required rows={3} placeholder="Answer" className={inputCls} aria-label="New answer" />
              <button className={btnCls}>Add question</button>
            </form>
          </Card>

          <Card title="References and sources">
            <p className="mb-3 text-xs text-muted">Shown at the foot of the profile, after the two sources every profile cites (the 1999 Constitution and the 2006 census).</p>
            {s.references.map((r) => (
              <form key={r.id} action={saveReferenceAction} className="mb-3 grid gap-2 rounded-lg border border-border p-3 sm:grid-cols-2">
                <input type="hidden" name="stateId" value={s.id} /><input type="hidden" name="id" value={r.id} />
                <input name="label" defaultValue={r.label} className={`${inputCls} sm:col-span-2`} aria-label="Title" />
                <input name="publisher" defaultValue={r.publisher ?? ""} placeholder="Publisher" className={inputCls} />
                <input name="url" defaultValue={r.url ?? ""} placeholder="https://…" className={inputCls} />
                <label className="text-xs">Accessed <input type="date" name="accessedOn" defaultValue={day(r.accessedOn)} className={inputCls} /></label>
                <label className="text-xs">Order <input type="number" name="sortOrder" defaultValue={r.sortOrder} className={inputCls} /></label>
                <div className="flex gap-2 sm:col-span-2"><button className={btnGhostCls}>Save</button><button formAction={deleteReferenceAction} name="id" value={r.id} className={btnGhostCls}>Remove</button></div>
              </form>
            ))}
            <form action={saveReferenceAction} className="grid gap-2 rounded-lg border border-dashed border-border p-3 sm:grid-cols-2">
              <input type="hidden" name="stateId" value={s.id} />
              <input name="label" required placeholder="Title of the source" className={`${inputCls} sm:col-span-2`} />
              <input name="publisher" placeholder="Publisher" className={inputCls} />
              <input name="url" placeholder="https://…" className={inputCls} />
              <label className="text-xs">Accessed <input type="date" name="accessedOn" className={inputCls} /></label>
              <div className="sm:col-span-2"><button className={btnCls}>Add reference</button></div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
