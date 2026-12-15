import prisma from "@/lib/prisma";
import ImageUpload from "../components/ImageUpload";
import { saveStatePhotoAction, saveGovernorPhotoAction, saveGovernmentHousePhotoAction, savePlaceAction } from "../actions";

const field = "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm";
export default async function ContentManager() {
  const states = await prisma.state.findMany({ orderBy: { name: "asc" }, include: { places: { orderBy: { name: "asc" } } } });
  return <div className="space-y-7">
    <header><h1 className="font-display text-2xl font-bold text-ink">Visual content manager</h1><p className="mt-1 text-sm text-muted">Upload and manage state banners, governor portraits, attractions and institution images.</p></header>
    <section className="rounded-xl border border-border bg-white p-4"><h2 className="mb-3 font-semibold">State and governor photographs</h2>
      <div className="grid gap-4 lg:grid-cols-2">{states.map(s => <div key={s.id} className="space-y-4 rounded-lg border border-border p-3">
        <h3 className="font-semibold">{s.name}</h3>
        <form action={saveStatePhotoAction} className="space-y-2"><input type="hidden" name="stateId" value={s.id}/><p className="text-xs font-semibold text-muted">STATE BACKGROUND</p><ImageUpload name="imageUrl" category="state-images" initialUrl={s.imageUrl || ""}/><input name="imageCredit" placeholder="Photographer / credit" className={field}/><input name="imageLicense" placeholder="Image licence" className={field}/><input name="imageSourceUrl" placeholder="Source page URL (https://…)" className={field}/><button className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white">Save state image</button></form>
        <form action={saveGovernorPhotoAction} className="space-y-2 border-t border-border pt-3"><input type="hidden" name="stateId" value={s.id}/><p className="text-xs font-semibold text-muted">GOVERNOR PORTRAIT</p><input name="governorName" defaultValue={s.governorName || ""} placeholder="Current governor's name" required className={field}/><ImageUpload name="photoUrl" category="governors" initialUrl={s.governorPhotoUrl || ""}/><input name="credit" placeholder="Photographer / credit" className={field}/><input name="license" placeholder="Image licence" className={field}/><input name="sourceUrl" placeholder="Source page URL" className={field}/><button className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white">Save governor</button></form>
        <form action={saveGovernmentHousePhotoAction} className="space-y-2 border-t border-border pt-3"><input type="hidden" name="stateId" value={s.id}/><p className="text-xs font-semibold text-muted">{s.name === "Federal Capital Territory" ? "FCT ADMINISTRATION HEADQUARTERS" : "GOVERNMENT HOUSE"} (shown under the contact address)</p><ImageUpload name="photoUrl" category="government-houses" initialUrl={s.governmentHousePhotoUrl || ""}/><input name="credit" placeholder="Photographer / credit" className={field}/><input name="license" placeholder="Image licence" className={field}/><input name="sourceUrl" placeholder="Source page URL" className={field}/><button className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white">Save photo</button></form>
      </div>)}</div>
    </section>
    <section className="rounded-xl border border-border bg-white p-4"><h2 className="mb-3 font-semibold">Add or update an attraction / institution</h2>
      <form action={savePlaceAction} className="grid gap-3 md:grid-cols-2">
        <select name="stateId" required className={field}><option value="">Select state</option>{states.map(s=><option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <select name="kind" className={field}><option value="ATTRACTION">Tourist attraction</option><option value="UNIVERSITY">University / institution</option></select>
        <input name="name" required placeholder="Name" className={field}/><input name="location" placeholder="Town / location" className={field}/>
        <input name="website" placeholder="Official website" className={field}/><div className="md:col-span-2"><ImageUpload name="imageUrl" category="places"/></div>
        <textarea name="description" placeholder="Description" rows={3} className={field+" md:col-span-2"}/>
        <button className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white md:col-span-2">Save attraction / institution</button>
      </form>
      <div className="mt-5 grid gap-2 sm:grid-cols-2">{states.flatMap(s=>s.places.map(p=><div key={p.id} className="flex items-center gap-3 rounded-lg bg-page p-2 text-xs"><img src={p.imageUrl || "/logo.svg"} alt="" className="h-10 w-14 rounded object-cover"/><span>{p.name} · {s.name} · {p.kind}</span></div>))}</div>
    </section>
  </div>;
}
