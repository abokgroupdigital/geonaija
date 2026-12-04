import Link from "next/link";
import prisma from "@/lib/prisma";
import { saveStateContentAction } from "../actions";
import { Card, Field, PHOTO_HELP, UploadField, btnCls, inputCls } from "../_ui";
import { storageConfig } from "@/lib/storage";

export default async function AdminStates({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state: sel } = await searchParams;
  const states = await prisma.state.findMany({ orderBy: { name: "asc" } });
  const s = states.find((x) => x.id === sel || x.name === sel);
  const d = (v: Date | null) => (v ? v.toISOString().slice(0, 10) : "");
  const canUpload = !!storageConfig();
  const list = (v: string[]) => v.join("\n");
  return (
    <div className="space-y-4 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">States &amp; governors</h1>
      <p className="text-muted">Edit everything that appears at the top of a state profile: hero photograph, slogan, governor, governor photograph, government contact and infrastructure lists. Photos saved here go live immediately; the governor photo is tied to the governor&apos;s name, so if the name changes the old photo disappears until you add a new one. Only enter details you have verified.</p>
      <div className="flex flex-wrap gap-1.5">
        {states.map((x) => (
          <Link key={x.id} href={`/admin/states?state=${encodeURIComponent(x.id)}`} className={`rounded-full border px-2.5 py-0.5 text-xs ${s?.id === x.id ? "border-primary bg-primary text-white" : "border-border bg-white text-body hover:border-primary"}`}>
            {x.name}{x.imageStatus === "APPROVED" ? " ✓" : ""}
          </Link>
        ))}
      </div>
      {!s ? <p className="text-muted">Choose a state above. ✓ = has a hero photograph.</p> : (
        <form action={saveStateContentAction} className="space-y-4" key={s.id} encType="multipart/form-data">
          <input type="hidden" name="stateId" value={s.id} />
          <Card title={`${s.name}: identity`}>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Slogan / nickname" hint="Only if verified, e.g. The Confluence State"><input name="slogan" defaultValue={s.slogan ?? ""} className={inputCls} /></Field>
              <Field label="Official government website (https)"><input name="officialWebsite" defaultValue={s.officialWebsite ?? ""} className={inputCls} /></Field>
              <Field label="Local government areas"><input type="number" name="lgaCount" defaultValue={s.lgaCount ?? ""} className={inputCls} /></Field>
              <Field label="Senatorial districts"><input type="number" name="senatorialDistricts" defaultValue={s.senatorialDistricts ?? ""} className={inputCls} /></Field>
            </div>
          </Card>
          <Card title="Hero photograph">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Photo URL" hint={PHOTO_HELP}><input name="imageUrl" defaultValue={s.imageUrl ?? ""} className={inputCls} /></Field>
              <UploadField name="imageFile" enabled={canUpload} />
              <Field label="Credit (photographer)"><input name="imageCredit" defaultValue={s.imageCredit ?? ""} className={inputCls} /></Field>
              <Field label="Licence" hint="e.g. Own work, CC BY-SA 4.0"><input name="imageLicense" defaultValue={s.imageLicense ?? ""} className={inputCls} /></Field>
              <Field label="Source page (https)"><input name="imageSourceUrl" defaultValue={s.imageSourceUrl ?? ""} className={inputCls} /></Field>
              <Field label="Image description (alt text)" hint="What the photo shows, for screen readers"><input name="imageAlt" defaultValue={s.imageAlt ?? ""} className={inputCls} /></Field>
            </div>
            <p className="mt-2 text-xs text-muted">Leave the URL empty (and upload nothing) to remove the hero photograph.</p>
          </Card>
          <Card title="Governor">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Name"><input name="governorName" defaultValue={s.governorName ?? ""} className={inputCls} /></Field>
              <Field label="Title before the name" hint="e.g. Alhaji, Dr., Barr. Shown on the profile only"><input name="governorTitle" defaultValue={s.governorTitle ?? ""} className={inputCls} /></Field>
              <Field label="Deputy governor (verified)"><input name="deputyGovernorName" defaultValue={s.deputyGovernorName ?? ""} className={inputCls} /></Field>
              <Field label="Party"><input name="governorParty" defaultValue={s.governorParty ?? ""} className={inputCls} /></Field>
              <Field label="Assumed office"><input type="date" name="governorAssumedOffice" defaultValue={d(s.governorAssumedOffice)} className={inputCls} /></Field>
              <div />
              <div className="sm:col-span-2"><Field label="Governance / biography"><textarea name="governorProfile" rows={4} defaultValue={s.governorProfile ?? ""} className={inputCls} /></Field></div>
              <Field label="Portrait URL" hint={PHOTO_HELP}><input name="governorPhotoUrl" defaultValue={s.governorPhotoUrl ?? ""} className={inputCls} /></Field>
              <UploadField name="governorPhotoFile" enabled={canUpload} />
              <Field label="Portrait credit"><input name="governorPhotoCredit" defaultValue={s.governorPhotoCredit ?? ""} className={inputCls} /></Field>
              <Field label="Portrait licence"><input name="governorPhotoLicense" defaultValue={s.governorPhotoLicense ?? ""} className={inputCls} /></Field>
              <Field label="Portrait source page (https)"><input name="governorPhotoSourceUrl" defaultValue={s.governorPhotoSourceUrl ?? ""} className={inputCls} /></Field>
            </div>
            <p className="mt-2 text-xs text-muted">Check that the portrait really shows the serving governor before saving.</p>
          </Card>
          <Card title="Infrastructure &amp; government (one item per line)">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Industries"><textarea name="industries" rows={3} defaultValue={list(s.industries)} className={inputCls} /></Field>
              <Field label="Major roads"><textarea name="majorRoads" rows={3} defaultValue={list(s.majorRoads)} className={inputCls} /></Field>
              <Field label="Airports"><textarea name="airports" rows={3} defaultValue={list(s.airports)} className={inputCls} /></Field>
              <Field label="Railways"><textarea name="railways" rows={3} defaultValue={list(s.railways)} className={inputCls} /></Field>
              <Field label="Seaports & inland waterways"><textarea name="waterways" rows={3} defaultValue={list(s.waterways)} className={inputCls} /></Field>
              <Field label="Government institutions / offices"><textarea name="governmentOffices" rows={3} defaultValue={list(s.governmentOffices)} className={inputCls} /></Field>
            </div>
          </Card>
          <Card title="Official government contact">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2"><Field label="Address"><input name="contactAddress" defaultValue={s.contactAddress ?? ""} className={inputCls} /></Field></div>
              <Field label="Telephone"><input name="contactPhone" defaultValue={s.contactPhone ?? ""} className={inputCls} /></Field>
              <Field label="Email"><input name="contactEmail" defaultValue={s.contactEmail ?? ""} className={inputCls} /></Field>
            </div>
            <p className="mt-2 text-xs text-muted">Copy these from an official government source. Never guess a number or address; empty fields are simply not shown.</p>
          </Card>
          <button className={btnCls}>Save {s.name}</button>
        </form>
      )}
    </div>
  );
}
