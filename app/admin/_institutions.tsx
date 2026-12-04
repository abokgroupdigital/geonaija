import Link from "next/link";
import prisma from "@/lib/prisma";
import { createInstitutionAction } from "./actions";
import { Card, Field, btnCls, inputCls } from "./_ui";
import { INSTITUTION_TYPES, OWNERSHIPS, inSection, type InstitutionSection } from "@/lib/content";

const COPY = {
  universities: { title: "Universities & colleges", noun: "institution", types: INSTITUTION_TYPES.filter((t) => t !== "School"), help: "Universities, polytechnics and colleges of education. Add a missing one here; edit details, photo and visibility with “Edit”." },
  schools: { title: "Schools", noun: "school", types: ["School"] as const, help: "Primary and secondary schools. Add one here; edit details, photo and visibility with “Edit”." },
} as const;

/** Shared admin screen for /admin/universities and /admin/schools (both are Places of kind UNIVERSITY, split by institutionType). */
export default async function InstitutionManager({ section, state: sel }: { section: InstitutionSection; state?: string }) {
  const c = COPY[section];
  const states = await prisma.state.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  const st = states.find((s) => s.id === sel);
  const rows = (await prisma.place.findMany({ where: { kind: "UNIVERSITY", ...(st ? { stateId: st.id } : {}) }, include: { state: { select: { name: true } } }, orderBy: [{ state: { name: "asc" } }, { name: "asc" }], take: 400 }))
    .filter((p) => inSection(p.institutionType, section));
  const base = `/admin/${section}`;
  return (
    <div className="space-y-5 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">{c.title}</h1>
      <p className="text-muted">{c.help}</p>
      <Card title={`Add a ${c.noun}`}>
        <form action={createInstitutionAction} className="grid gap-3 sm:grid-cols-2">
          <Field label="State"><select name="stateId" required defaultValue={st?.id ?? ""} className={inputCls}><option value="" disabled>Choose…</option>{states.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Name"><input name="name" required className={inputCls} /></Field>
          <Field label="Type"><select name="institutionType" className={inputCls}>{c.types.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Ownership"><select name="ownership" className={inputCls}><option value="">—</option>{OWNERSHIPS.map((t) => <option key={t}>{t}</option>)}</select></Field>
          <Field label="Location / address"><input name="location" className={inputCls} /></Field>
          <Field label="Website (https)"><input name="website" className={inputCls} /></Field>
          <Field label="Year established"><input type="number" name="established" className={inputCls} /></Field>
          <div className="sm:col-span-2"><Field label="Description"><textarea name="description" rows={2} className={inputCls} /></Field></div>
          <div className="sm:col-span-2"><button className={btnCls}>Add</button> <span className="text-xs text-muted">Shown on the state page straight away; add a photo afterwards via Edit.</span></div>
        </form>
      </Card>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <Link href={base} className={`rounded-full border px-2.5 py-0.5 ${!st ? "border-primary bg-primary text-white" : "border-border bg-white"}`}>All states</Link>
        {states.map((s) => <Link key={s.id} href={`${base}?state=${encodeURIComponent(s.id)}`} className={`rounded-full border px-2.5 py-0.5 ${st?.id === s.id ? "border-primary bg-primary text-white" : "border-border bg-white hover:border-primary"}`}>{s.name}</Link>)}
      </div>
      <Card title={`${rows.length} listed${st ? ` in ${st.name}` : ""}`}>
        {rows.length === 0 ? <p className="text-muted">None yet{section === "universities" ? " — names come from the state records once photos are proposed, or add one above" : ""}.</p> : (
          <ul className="divide-y divide-border">
            {rows.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium text-ink">{p.name}{!p.isPublished && <span className="ml-2 text-xs text-red-600">(hidden)</span>}</p>
                  <p className="text-xs text-muted">{[p.state.name, p.institutionType, p.ownership, p.established ? `est. ${p.established}` : null, p.imageStatus === "APPROVED" ? "photo ✓" : p.imageStatus === "PENDING" ? "photo pending" : "no photo"].filter(Boolean).join(" · ")}</p>
                </div>
                <Link href={`/admin/places?state=${encodeURIComponent(p.stateId)}&place=${p.id}`} className="rounded-lg border border-border px-3 py-1 text-xs font-semibold text-ink hover:bg-border-soft">Edit</Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
