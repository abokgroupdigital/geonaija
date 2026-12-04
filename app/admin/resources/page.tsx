import Link from "next/link";
import prisma from "@/lib/prisma";
import { saveResourceAction } from "../actions";
import { storageConfig } from "@/lib/storage";
import { Card, Field, PHOTO_HELP, UPLOAD_HELP, btnCls, inputCls } from "../_ui";

export default async function AdminResources({ searchParams }: { searchParams: Promise<{ state?: string; resource?: string }> }) {
  const { state: sel, resource: rid } = await searchParams;
  const states = await prisma.state.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } });
  const st = states.find((x) => x.id === sel);
  const resources = st ? await prisma.resource.findMany({ where: { stateId: st.id }, orderBy: { name: "asc" } }) : [];
  const r = resources.find((x) => String(x.id) === rid);
  return (
    <div className="space-y-4 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Natural resources</h1>
      <p className="text-muted">Add a photograph, description and location to each natural-resource card on a state profile. Photos saved here go live immediately; credit and licence are required and shown beside the photo.</p>
      <div className="flex flex-wrap gap-1.5">
        {states.map((x) => <Link key={x.id} href={`/admin/resources?state=${encodeURIComponent(x.id)}`} className={`rounded-full border px-2.5 py-0.5 text-xs ${st?.id === x.id ? "border-primary bg-primary text-white" : "border-border bg-white text-body hover:border-primary"}`}>{x.name}</Link>)}
      </div>
      {st && resources.length === 0 && <p className="text-muted">No resources recorded for {st.name} yet.</p>}
      {st && resources.length > 0 && (
        <ul className="grid gap-1.5 sm:grid-cols-2">
          {resources.map((x) => <li key={x.id}><Link href={`/admin/resources?state=${encodeURIComponent(st.id)}&resource=${x.id}`} className={`block rounded-lg border px-3 py-1.5 ${r?.id === x.id ? "border-primary bg-mint" : "border-border bg-white hover:border-primary"}`}>{x.type === "MINERAL" ? "⛏️" : "🌾"} {x.name}{x.imageUrl ? " ✓" : ""}</Link></li>)}
        </ul>
      )}
      {r && (
        <form action={saveResourceAction} className="space-y-4" key={r.id} encType="multipart/form-data">
          <input type="hidden" name="id" value={r.id} />
          <Card title={r.name}>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Description"><textarea name="description" rows={3} defaultValue={r.description ?? ""} className={inputCls} /></Field></div>
              <Field label="Location within the state"><input name="locationWithinState" defaultValue={r.locationWithinState ?? ""} className={inputCls} /></Field>
              <div />
              <Field label="Photo URL" hint={PHOTO_HELP}><input name="imageUrl" defaultValue={r.imageUrl ?? ""} className={inputCls} /></Field>
              {storageConfig() ? <Field label="Or upload a photo" hint={UPLOAD_HELP}><input type="file" name="imageFile" accept="image/jpeg,image/png,image/webp" className={inputCls} /></Field> : <p className="text-xs text-muted">Uploads need SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY. Until then, paste a photo address.</p>}
              <Field label="Photo credit"><input name="imageCredit" defaultValue={r.imageCredit ?? ""} className={inputCls} /></Field>
              <Field label="Photo licence"><input name="imageLicense" defaultValue={r.imageLicense ?? ""} className={inputCls} /></Field>
              <Field label="Photo source page (https)"><input name="imageSourceUrl" defaultValue={r.imageSourceUrl ?? ""} className={inputCls} /></Field>
              <Field label="Image description (alt text)"><input name="imageAlt" defaultValue={r.imageAlt ?? ""} className={inputCls} /></Field>
            </div>
          </Card>
          <button className={btnCls}>Save</button>
        </form>
      )}
    </div>
  );
}
