"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

export interface ManagerCard {
  category: string; hint: string; title: string; description: string; altText: string; imageCredit: string; imageLicense: string; sourceUrl: string;
  isActive: boolean; hasOwnImage: boolean; shownUrl: string | null; shownAlt: string; shownFromLibrary: boolean;
}

const MAX = 4 * 1024 * 1024;
const OK_TYPES = ["image/jpeg", "image/png", "image/webp"];
const input = "w-full rounded-lg border border-border bg-white px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none";
const btn = "rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-50";

function Row({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold text-ink">{label}</span>{children}{hint && <span className="mt-0.5 block text-[11px] text-muted">{hint}</span>}</label>;
}

function CardEditor({ c, storageReady }: { c: ManagerCard; storageReady: boolean }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [f, setF] = useState({ title: c.title, description: c.description, altText: c.altText, imageCredit: c.imageCredit, imageLicense: c.imageLicense, sourceUrl: c.sourceUrl, isActive: c.isActive });
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof typeof f, v: string | boolean) => setF((p) => ({ ...p, [k]: v }));

  function choose(e: React.ChangeEvent<HTMLInputElement>) {
    const picked = e.target.files?.[0] ?? null;
    setMsg(null);
    if (preview) URL.revokeObjectURL(preview);
    if (!picked) { setFile(null); setPreview(null); return; }
    if (!OK_TYPES.includes(picked.type)) { setMsg({ ok: false, text: "Use a JPG, PNG or WebP image." }); e.target.value = ""; setFile(null); setPreview(null); return; }
    if (picked.size > MAX) { setMsg({ ok: false, text: `That file is ${(picked.size / 1024 / 1024).toFixed(1)} MB. The limit is 4 MB: resize it first.` }); e.target.value = ""; setFile(null); setPreview(null); return; }
    setFile(picked); setPreview(URL.createObjectURL(picked));
  }
  function clearChoice() { if (preview) URL.revokeObjectURL(preview); setFile(null); setPreview(null); if (fileRef.current) fileRef.current.value = ""; }

  function save() {
    setBusy(true); setMsg(null); setProgress(file ? 0 : null);
    const fd = new FormData();
    fd.set("category", c.category);
    Object.entries(f).forEach(([k, v]) => fd.set(k, String(v)));
    if (file) fd.set("file", file);
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/admin/si-homepage");
    xhr.timeout = 45_000;
    xhr.upload.onprogress = (ev) => { if (ev.lengthComputable) setProgress(Math.round((ev.loaded / ev.total) * 100)); };
    xhr.onerror = () => { setBusy(false); setProgress(null); setMsg({ ok: false, text: "The connection dropped before the upload finished. Nothing was changed: try again." }); };
    xhr.ontimeout = () => { setBusy(false); setProgress(null); setMsg({ ok: false, text: "The upload timed out before finishing. Nothing was changed: try again." }); };
    xhr.onload = () => {
      setBusy(false); setProgress(null);
      let body: { error?: string; message?: string } = {};
      try { body = JSON.parse(xhr.responseText); } catch { /* not JSON */ }
      if (xhr.status >= 200 && xhr.status < 300) { setMsg({ ok: true, text: body.message ?? "Saved." }); clearChoice(); router.refresh(); }
      else setMsg({ ok: false, text: body.error ?? `The save failed (HTTP ${xhr.status}).` });
    };
    xhr.send(fd);
  }

  async function remove() {
    if (!confirm(`Remove the picture from “${f.title}”? The card keeps its text and returns to its default look.`)) return;
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(`/api/admin/si-homepage?category=${c.category}`, { method: "DELETE" });
      const body = await res.json().catch(() => ({}));
      if (res.ok) { setMsg({ ok: true, text: body.message ?? "Image removed." }); setF((p) => ({ ...p, altText: "", imageCredit: "", imageLicense: "", sourceUrl: "" })); router.refresh(); }
      else setMsg({ ok: false, text: body.error ?? `Could not remove the image (HTTP ${res.status}).` });
    } catch { setMsg({ ok: false, text: "Could not reach the server. Try again." }); }
    setBusy(false);
  }

  const shownLabel = c.shownUrl ? (c.shownFromLibrary ? "Shown now: an approved photo from the GeoNaija library (no homepage picture is active)" : "Shown now on the homepage") : "Shown now: no picture (the card uses its default background)";
  return (
    <section className="rounded-2xl border border-border bg-white p-5 shadow-sm" aria-labelledby={`h-${c.category}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`h-${c.category}`} className="font-display text-base font-bold text-ink">{c.title}</h2>
        <label className="flex items-center gap-2 text-xs font-semibold text-ink"><input type="checkbox" checked={f.isActive} onChange={(e) => set("isActive", e.target.checked)} /> Active (show this picture)</label>
      </div>
      <p className="text-xs text-muted">{c.hint}</p>
      <div className="mt-4 grid gap-5 md:grid-cols-[240px_1fr]">
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">{preview ? "New picture (not saved yet)" : shownLabel}</p>
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-[#0a2a1c]">
            {preview || c.shownUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview ?? c.shownUrl!} alt={preview ? "Preview of the chosen file" : c.shownAlt} className="h-full w-full object-cover" referrerPolicy="no-referrer" />
            ) : <div className="flex h-full items-center justify-center p-4 text-center text-xs text-white/60">No picture</div>}
          </div>
          {progress !== null && (
            <div role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress" className="h-2 overflow-hidden rounded-full bg-border">
              <div className="h-full bg-primary transition-all" style={{ width: `${progress}%` }} />
            </div>
          )}
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <Row label="Title"><input className={input} value={f.title} maxLength={80} onChange={(e) => set("title", e.target.value)} /></Row>
          <Row label="Description"><input className={input} value={f.description} maxLength={200} onChange={(e) => set("description", e.target.value)} /></Row>
          <div className="sm:col-span-2">
            <Row label={c.hasOwnImage ? "Replace image" : "Upload image"} hint={storageReady ? "JPG, PNG or WebP, up to 4 MB. Landscape or portrait both work; the card crops to fit." : "Storage is not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY first."}>
              <span className="flex flex-wrap items-center gap-2">
                <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" onChange={choose} disabled={!storageReady || busy} className={`${input} flex-1 file:mr-3 file:rounded file:border-0 file:bg-[#e8f3ec] file:px-2 file:py-1 file:text-xs`} />
                {file && <button type="button" onClick={clearChoice} className="rounded-lg border border-border px-3 py-2 text-xs">Cancel</button>}
              </span>
            </Row>
          </div>
          <div className="sm:col-span-2"><Row label="Alternative text" hint="Describe what the picture shows, for screen readers. Required with a picture."><input className={input} value={f.altText} maxLength={300} onChange={(e) => set("altText", e.target.value)} /></Row></div>
          <Row label="Credit (photographer or owner)"><input className={input} value={f.imageCredit} maxLength={200} onChange={(e) => set("imageCredit", e.target.value)} /></Row>
          <Row label="Licence" hint="e.g. Own work, CC BY-SA 4.0"><input className={input} value={f.imageLicense} maxLength={200} onChange={(e) => set("imageLicense", e.target.value)} /></Row>
          <div className="sm:col-span-2"><Row label="Source URL (https, where applicable)"><input className={input} value={f.sourceUrl} maxLength={500} onChange={(e) => set("sourceUrl", e.target.value)} /></Row></div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="button" className={btn} onClick={save} disabled={busy}>{busy ? (progress !== null ? `Uploading… ${progress}%` : "Saving…") : file ? (c.hasOwnImage ? "Replace and save" : "Upload and save") : "Save"}</button>
        {c.hasOwnImage && <button type="button" onClick={remove} disabled={busy} className="rounded-lg border border-red-300 px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Remove image</button>}
        {msg && <p role={msg.ok ? "status" : "alert"} className={`text-sm font-medium ${msg.ok ? "text-primary" : "text-red-700"}`}>{msg.text}</p>}
      </div>
    </section>
  );
}

export default function HomepageImageManager({ items, storageReady }: { items: ManagerCard[]; storageReady: boolean }) {
  return <div className="space-y-5">{items.map((c) => <CardEditor key={c.category} c={c} storageReady={storageReady} />)}</div>;
}
