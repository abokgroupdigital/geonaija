import Link from "next/link";
import prisma from "@/lib/prisma";
import { createPlaceAction, savePlaceAction } from "../actions";
import { storageConfig } from "@/lib/storage";
import { Card, Field, PHOTO_HELP, UPLOAD_HELP, btnCls, inputCls } from "../_ui";
import { INSTITUTION_TYPES, OWNERSHIPS, PLACE_KINDS, PLACE_KIND_LABEL } from "@/lib/content";

const ICON: Record<string, string> = { UNIVERSITY: "🎓", ATTRACTION: "🏞️", FESTIVAL: "🎭", INDUSTRY: "🏭" };

export default async function AdminPlaces({ searchParams }: { searchParams: Promise<{ state?: string; place?: string }> }) {
  const { state: sel, place: placeId } = await searchParams;
  const states = await prisma.state.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  const st = states.find((x) => x.id === sel);
  const places = st ? await prisma.place.findMany({ where: { stateId: st.id }, orderBy: [{ kind: "asc" }, { name: "asc" }] }) : [];
  const p = places.find((x) => x.id === placeId);
  return (
    <div className="space-y-4 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Attractions &amp; places</h1>
      <p className="text-muted">Add details and photos to a state&apos;s tourist attractions, universities and other institutions. A place appears here once it has a row (created by <code>npm run db:enrich</code>, when a photo is proposed with <code>npm run images:fetch</code>, or with “Add a place” below).</p>
      <div className="flex flex-wrap gap-1.5">
        {states.map((x) => <Link key={x.id} href={`/admin/places?state=${encodeURIComponent(x.id)}`} className={`rounded-full border px-2.5 py-0.5 text-xs ${st?.id === x.id ? "border-primary bg-primary text-white" : "border-border bg-white text-body hover:border-primary"}`}>{x.name}</Link>)}
      </div>
      {st && places.length === 0 && <p className="text-muted">No places recorded for {st.name} yet.</p>}
      {st && places.length > 0 && (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {places.map((x) => (
            <li key={x.id}><Link href={`/admin/places?state=${encodeURIComponent(st.id)}&place=${x.id}`} className={`block rounded-lg border px-3 py-1.5 ${p?.id === x.id ? "border-primary bg-mint" : "border-border bg-white hover:border-primary"}`}>
              {ICON[x.kind] ?? "📍"} {x.name} {!x.isPublished && <span className="text-xs text-red-600">(hidden)</span>}
            </Link></li>
          ))}
        </ul>
      )}
      {st && (
        <Card title={`Add a place to ${st.name}`}>
          <form action={createPlaceAction} className="grid gap-3 sm:grid-cols-2">
            <input type="hidden" name="stateId" value={st.id} />
            <Field label="Type"><select name="kind" className={inputCls}>{PLACE_KINDS.filter((k) => k !== "UNIVERSITY").map((k) => <option key={k} value={k}>{PLACE_KIND_LABEL[k]}</option>)}</select></Field>
            <Field label="Name"><input name="name" required className={inputCls} /></Field>
            <Field label="Location"><input name="location" className={inputCls} /></Field>
            <Field label="Short description (verified facts only)"><input name="description" className={inputCls} /></Field>
            <div className="sm:col-span-2"><button className={btnCls}>Add place</button></div>
          </form>
          <p className="mt-2 text-xs text-muted">Universities and other institutions are added under Universities / Schools. After adding, open the place below to upload its photograph.</p>
        </Card>
      )}
      {p && (
        <form action={savePlaceAction} className="space-y-4" key={p.id} encType="multipart/form-data">
          <input type="hidden" name="id" value={p.id} />
          <Card title={`${p.name} (${PLACE_KIND_LABEL[p.kind]})`}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Description"><textarea name="description" rows={3} defaultValue={p.description ?? ""} className={inputCls} /></Field></div>
              <Field label="Location / address"><input name="location" defaultValue={p.location ?? ""} className={inputCls} /></Field>
              {p.kind !== "UNIVERSITY" ? (<>
                <Field label="GPS (lat, lng)" hint="e.g. 6.4541, 3.3947"><input name="gpsCoords" defaultValue={p.gpsCoords ?? ""} className={inputCls} /></Field>
                <Field label="Operating hours"><input name="operatingHours" defaultValue={p.operatingHours ?? ""} className={inputCls} /></Field>
                <Field label="Admission fee"><input name="admissionFee" defaultValue={p.admissionFee ?? ""} className={inputCls} /></Field>
              </>) : (<>
                <Field label="Type"><select name="institutionType" defaultValue={p.institutionType ?? ""} className={inputCls}><option value="">—</option>{INSTITUTION_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
                <Field label="Ownership"><select name="ownership" defaultValue={p.ownership ?? ""} className={inputCls}><option value="">—</option>{OWNERSHIPS.map((t) => <option key={t}>{t}</option>)}</select></Field>
                <Field label="Website (https)"><input name="website" defaultValue={p.website ?? ""} className={inputCls} /></Field>
                <Field label="Year established"><input type="number" name="established" defaultValue={p.established ?? ""} className={inputCls} /></Field>
              </>)}
              <Field label="Photo URL" hint={PHOTO_HELP}><input name="imageUrl" defaultValue={p.imageUrl ?? ""} className={inputCls} /></Field>
              {storageConfig() ? <Field label="Or upload a photo" hint={UPLOAD_HELP}><input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp" className={inputCls} /></Field> : <p className="text-xs text-muted">Uploads need SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Until then, paste a photo address.</p>}
              <Field label="Image description (alt text)" hint="What the photo shows, for screen readers"><input name="imageAlt" defaultValue={p.imageAlt ?? ""} className={inputCls} /></Field>
              <Field label="Photo credit"><input name="imageCredit" defaultValue={p.imageCredit ?? ""} className={inputCls} /></Field>
              <Field label="Photo licence"><input name="imageLicense" defaultValue={p.imageLicense ?? ""} className={inputCls} /></Field>
              <Field label="Photo source page (https)"><input name="imageSourceUrl" defaultValue={p.imageSourceUrl ?? ""} className={inputCls} /></Field>
            </div>
            <label className="mt-3 flex items-center gap-2 text-xs"><input type="checkbox" name="isPublished" defaultChecked={p.isPublished} /> Show on the public state page</label>
          </Card>
          <button className={btnCls}>Save</button>
        </form>
      )}
    </div>
  );
}
