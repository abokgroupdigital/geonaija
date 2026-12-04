"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type Ref } from "react";
import { ArrowUp, FileText, ImageIcon, Paperclip } from "lucide-react";

export interface ComposerProps {
  variant: "hero" | "dock";
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  busy: boolean;
  ref?: Ref<HTMLTextAreaElement>;
  visionAvailable: boolean;
  signedIn: boolean;
  authAvailable: boolean;
  onPickImages: (files: FileList | null) => void;
  onPickDocument: (file: File | undefined) => void;
  attachments: { name: string }[];
  onRemoveAttachment: (i: number) => void;
  documents: { id: string; title: string }[];
  uploadMsg: string;
}

/**
 * One composer used in two places: the large field inside the hero (empty state) and the docked field under a
 * conversation. Enter sends, Shift+Enter inserts a line break. Attachments: pictures (vision models only) and documents (signed-in).
 * Web search, reasoning and voice controls are intentionally absent: GeoNaija SI has no such features, and a dead button would be a lie.
 */
export default function Composer({ ref, ...p }: ComposerProps) {
  const [menu, setMenu] = useState(false);
  const imageInput = useRef<HTMLInputElement>(null);
  const docInput = useRef<HTMLInputElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const hero = p.variant === "hero";

  useEffect(() => {
    if (!menu) return;
    const down = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(false); };
    const key = (e: KeyboardEvent) => e.key === "Escape" && setMenu(false);
    document.addEventListener("mousedown", down); window.addEventListener("keydown", key);
    return () => { document.removeEventListener("mousedown", down); window.removeEventListener("keydown", key); };
  }, [menu]);

  const chips = (p.attachments.length > 0 || p.documents.length > 0 || p.uploadMsg) && (
    <div className={`flex flex-wrap items-center gap-2 text-xs ${hero ? "mb-2 text-white/85" : "mb-2 text-si-body"}`}>
      {p.attachments.map((a, i) => <span key={`i${i}`} className="inline-flex items-center gap-1 rounded-full bg-si-soft px-2.5 py-1 text-si-ink"><ImageIcon size={13} aria-hidden /> {a.name} <button type="button" aria-label={`Remove ${a.name}`} onClick={() => p.onRemoveAttachment(i)}>✕</button></span>)}
      {p.documents.map((d) => <span key={d.id} className="inline-flex items-center gap-1 rounded-full bg-si-soft px-2.5 py-1 text-si-ink"><FileText size={13} aria-hidden /> {d.title}</span>)}
      {p.uploadMsg && <span className={hero ? "text-white/70" : "text-si-muted"}>{p.uploadMsg}</span>}
    </div>
  );

  const attachMenu = (
    <div className="relative" ref={menuRef}>
      <button type="button" onClick={() => setMenu((v) => !v)} aria-label="Attach a file" aria-haspopup="menu" aria-expanded={menu}
        className={`flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm transition ${hero ? "text-[#4a5a50] hover:bg-black/5" : "text-si-muted hover:bg-si-soft hover:text-si-emerald"}`}>
        <Paperclip size={18} aria-hidden /> <span className={hero ? "sr-only" : ""}>Attach</span>
      </button>
      {menu && (
        <div role="menu" className={`absolute left-0 z-30 w-64 rounded-xl border border-si-line bg-si-surface p-1.5 text-sm text-si-body shadow-lg ${hero ? "top-11" : "bottom-12"}`}>
          {p.visionAvailable && (
            <button type="button" role="menuitem" onClick={() => { setMenu(false); imageInput.current?.click(); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left hover:bg-si-soft">
              <ImageIcon size={17} className="text-si-emerald" aria-hidden /> Attach a picture
            </button>
          )}
          {p.signedIn ? (
            <button type="button" role="menuitem" onClick={() => { setMenu(false); docInput.current?.click(); }} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left hover:bg-si-soft">
              <FileText size={17} className="text-si-emerald" aria-hidden /> Upload a document <span className="text-xs text-si-muted">PDF, DOCX, TXT, CSV</span>
            </button>
          ) : (
            <p className="px-3 py-2.5 text-xs leading-5 text-si-muted">
              {p.authAvailable ? <>Sign in to upload documents (PDF, DOCX, TXT, CSV) and ask about them. <Link href="/sign-in" className="font-semibold text-si-emerald underline">Sign in</Link></> : "Document upload needs accounts, which are not enabled on this server yet."}
            </p>
          )}
          {!p.visionAvailable && p.signedIn && <p className="px-3 pb-2 text-[11px] text-si-muted">Picture questions need a vision-capable AI model.</p>}
        </div>
      )}
      <input ref={imageInput} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => { p.onPickImages(e.target.files); e.target.value = ""; }} />
      <input ref={docInput} type="file" accept=".pdf,.docx,.txt,.md,.csv" className="sr-only" tabIndex={-1} onChange={(e) => { p.onPickDocument(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );

  const send = (
    <button type="submit" disabled={p.busy || !p.value.trim()} aria-label="Send message"
      className={`flex shrink-0 items-center justify-center rounded-full text-white transition disabled:opacity-40 ${hero ? "h-11 w-11 bg-[#0a3b25] hover:bg-[#0f5b37]" : "h-10 w-10 bg-si-emerald hover:bg-si-forest-2"}`}>
      <ArrowUp size={19} strokeWidth={2.4} aria-hidden />
    </button>
  );

  const field = (
    <textarea ref={ref} value={p.value} onChange={(e) => p.onChange(e.target.value)} onInput={(e) => { const el = e.currentTarget; el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, hero ? 128 : 160)}px`; }} rows={hero ? 1 : 2} maxLength={8000} aria-label="Your message"
      placeholder={hero ? "Ask GeoNaija SI anything..." : "Type your message..."}
      onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); p.onSubmit(); } }}
      className={`min-h-10 min-w-0 flex-1 resize-none overflow-y-auto bg-transparent leading-6 focus:outline-none ${hero ? "max-h-32 px-3 py-2.5 text-base text-[#17241d] placeholder:text-[#6b7a71] [&::placeholder]:overflow-hidden [&::placeholder]:text-ellipsis [&::placeholder]:whitespace-nowrap" : "max-h-40 px-1 py-1 text-[15px] text-si-ink placeholder:text-si-muted"}`} />
  );

  if (hero) {
    return (
      <div>
        {chips}
        <form onSubmit={(e) => { e.preventDefault(); p.onSubmit(); }} className="flex items-center gap-1 rounded-full border border-white/40 bg-white py-1.5 pl-3 pr-2 shadow-[0_6px_24px_rgba(0,0,0,0.25)] transition focus-within:ring-2 focus-within:ring-si-gold/70">
          {attachMenu}{field}{send}
        </form>
      </div>
    );
  }
  return (
    <div>
      {chips}
      <form onSubmit={(e) => { e.preventDefault(); p.onSubmit(); }} className="rounded-2xl border border-si-line bg-si-surface px-3 pb-2 pt-3 shadow-[0_2px_10px_rgba(10,42,28,0.07)] transition focus-within:border-si-emerald">
        {field}
        <div className="mt-1 flex items-center justify-between">{attachMenu}{send}</div>
      </form>
    </div>
  );
}
