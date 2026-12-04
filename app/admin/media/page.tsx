import prisma from "@/lib/prisma";
import { addMediaAction, deleteMediaAction, uploadMediaAction } from "../actions";
import { storageConfig } from "@/lib/storage";
import { Card, Field, btnCls, btnGhostCls, inputCls } from "../_ui";
import { MEDIA_CATEGORIES } from "@/lib/content";

export default async function AdminMedia({ searchParams }: { searchParams: Promise<{ category?: string }> }) {
  const { category } = await searchParams;
  const cat = (MEDIA_CATEGORIES as readonly string[]).includes(category ?? "") ? category : undefined;
  const items = await prisma.mediaItem.findMany({ where: cat ? { category: cat } : {}, orderBy: { createdAt: "desc" }, take: 200 });
  return (
    <div className="space-y-5 text-sm">
      <h1 className="font-display text-xl font-bold text-ink">Media library</h1>
      <p className="text-muted">Upload photos here, or register an image that is already online. Each item keeps its credit and licence, and you copy its URL into the State, Place, News or Branding forms.</p>
      <Card title="Upload an image">
        {storageConfig() ? (
          <form action={uploadMediaAction} className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field label="Image file" hint="JPG, PNG or WebP, up to 4 MB. Checked by its real content."><input type="file" name="file" accept="image/jpeg,image/png,image/webp" required className={inputCls} /></Field></div>
            <Field label="Category"><select name="category" className={inputCls}>{MEDIA_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Photographer / credit"><input name="photographer" className={inputCls} /></Field>
            <Field label="Licence" hint="e.g. Own work, CC BY-SA 4.0"><input name="license" className={inputCls} /></Field>
            <Field label="Description"><input name="description" className={inputCls} /></Field>
            <div className="sm:col-span-2"><button className={btnCls}>Upload</button></div>
          </form>
        ) : (
          <p className="text-muted">Uploads are not switched on yet. Add <code>SUPABASE_URL</code> and <code>SUPABASE_SERVICE_ROLE_KEY</code> to the environment (see <code>.env.example</code>), then redeploy. Until then, use “Add an image by address” below.</p>
        )}
      </Card>
      <Card title="Add an image by address">
        <form action={addMediaAction} className="grid gap-3 sm:grid-cols-2">
          <Field label="Name"><input name="filename" required className={inputCls} /></Field>
          <Field label="Image URL"><input name="url" required placeholder="https://… or /images/states/kano.jpg" className={inputCls} /></Field>
          <Field label="Category"><select name="category" className={inputCls}>{MEDIA_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Photographer / credit"><input name="photographer" className={inputCls} /></Field>
          <Field label="Licence"><input name="license" className={inputCls} /></Field>
          <Field label="Dimensions"><input name="dimensions" placeholder="1600x900" className={inputCls} /></Field>
          <Field label="File size (bytes)"><input type="number" name="fileSize" className={inputCls} /></Field>
          <Field label="Description"><input name="description" className={inputCls} /></Field>
          <div className="sm:col-span-2"><button className={btnCls}>Add</button></div>
        </form>
      </Card>
      <div className="flex flex-wrap gap-1.5 text-xs">
        <a href="/admin/media" className={`rounded-full border px-2.5 py-0.5 ${!cat ? "border-primary bg-primary text-white" : "border-border bg-white"}`}>All</a>
        {MEDIA_CATEGORIES.map((c) => <a key={c} href={`/admin/media?category=${encodeURIComponent(c)}`} className={`rounded-full border px-2.5 py-0.5 ${cat === c ? "border-primary bg-primary text-white" : "border-border bg-white"}`}>{c}</a>)}
      </div>
      {items.length === 0 ? <p className="text-muted">Nothing here yet.</p> : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((m) => (
            <article key={m.id} className="overflow-hidden rounded-xl border border-border bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.url} alt={m.description ?? m.filename} loading="lazy" referrerPolicy="no-referrer" className="h-36 w-full bg-mint object-cover" />
              <div className="space-y-1 p-3">
                <p className="truncate font-medium text-ink">{m.filename}</p>
                <p className="text-xs text-muted">{m.category}{m.license ? ` · ${m.license}` : ""}{m.photographer ? ` · ${m.photographer}` : ""}</p>
                <input readOnly value={m.url} className={`${inputCls} text-xs`} aria-label="Image URL" />
                <form action={deleteMediaAction}><input type="hidden" name="id" value={m.id} /><button className={btnGhostCls}>Remove from library</button></form>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
