"use client";
import { useState } from "react";

export default function ImageUpload({ name, category, initialUrl = "" }: { name: string; category: string; initialUrl?: string }) {
  const [url, setUrl] = useState(initialUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true); setError("");
    try {
      const body = new FormData(); body.set("file", file); body.set("category", category); body.set("altText", file.name);
      const response = await fetch("/api/admin/upload", { method: "POST", body });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Upload failed");
      setUrl(result.url);
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed"); }
    finally { setBusy(false); }
  }
  return <div className="space-y-2">
    <input type="hidden" name={name} value={url} />
    <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" onChange={(e) => upload(e.target.files?.[0])} className="block w-full text-xs" />
    {busy && <p className="text-xs text-muted">Uploading image…</p>}
    {error && <p role="alert" className="text-xs text-red-600">{error}</p>}
    {url && <div className="flex items-center gap-3"><img src={url} alt="Upload preview" className="h-16 w-24 rounded object-cover" /><button type="button" onClick={() => setUrl("")} className="text-xs text-red-600 underline">Remove</button><span className="break-all text-[10px] text-muted">Image ready</span></div>}
  </div>;
}
