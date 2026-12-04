"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import type { ChatMessage } from "@/lib/si/blocks";
import BrandMark from "@/app/components/geonaija/BrandMark";
import Markdown from "./Markdown";
import ImageGallery from "./ImageGallery";

const SOURCE_LABEL: Record<string, string> = { GEONAIJA_DATABASE: "GeoNaija database", USER_DOCUMENT: "Your document", EXTERNAL_SOURCE: "External source" };
const clock = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); };

export function AiAvatar({ size = 40 }: { size?: number }) {
  return <span aria-hidden style={{ width: size, height: size }} className="flex shrink-0 items-center justify-center rounded-full border border-si-gold/50 bg-white"><BrandMark size={Math.round(size * 0.78)} /></span>;
}
export function AiBadge() { return <span className="rounded-md border border-si-emerald/40 px-1.5 py-px text-[10px] font-semibold text-si-emerald">AI</span>; }

export default function MessageView({ m, canChoose = false, onChoose }: { m: ChatMessage; /** The newest tutor message may offer tap-to-answer buttons. */ canChoose?: boolean; onChoose?: (letter: string) => void }) {
  const [copied, setCopied] = useState(false);
  if (m.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] rounded-2xl rounded-br-md bg-si-bubble px-4 py-2.5 text-[15px] text-white sm:max-w-[75%]">
          {m.blocks?.attachments?.map((a) => <p key={a.name} className="mb-1 text-xs text-white/80">🖼 {a.name}</p>)}
          <p className="whitespace-pre-wrap break-words">{m.content}</p>
          <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-white/70">{clock(m.createdAt)} <Check size={11} aria-label="Sent" /></p>
        </div>
      </div>
    );
  }
  const b = m.blocks;
  return (
    <div className="flex gap-3">
      <AiAvatar />
      <div className="min-w-0 flex-1">
        <div className="max-w-full rounded-2xl rounded-tl-md border border-si-line bg-si-surface px-4 pb-3 pt-3 shadow-[0_1px_3px_rgba(10,42,28,0.06)]">
          <p className="mb-1.5 flex items-center gap-2 text-sm font-semibold text-si-ink">GeoNaija SI <AiBadge /><span className="ml-auto text-[11px] font-normal text-si-muted">{clock(m.createdAt)}</span></p>
          {b?.images && b.images.length > 0 && <ImageGallery images={b.images} />}
          <Markdown>{m.content}</Markdown>
          {b?.diagram && (
            // Drawn by GeoNaija from numbers only; shown through <img> so it can never run script.
            <figure className="mt-3 overflow-hidden rounded-xl border border-si-line bg-white p-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`data:image/svg+xml;utf8,${encodeURIComponent(b.diagram.svg)}`} alt={b.diagram.alt} className="mx-auto h-auto max-w-full" />
              <figcaption className="px-2 pb-1 pt-0.5 text-center text-[11px] text-si-muted">{b.diagram.alt}</figcaption>
            </figure>
          )}
          {canChoose && onChoose && b?.choices && b.choices.length > 0 && (
            <div role="group" aria-label="Choose your answer" className="mt-3 flex flex-wrap gap-2">
              {b.choices.map((c) => <button key={c} type="button" onClick={() => onChoose(c)} className="h-10 min-w-10 rounded-lg border border-si-emerald/50 bg-white px-3 text-sm font-semibold text-si-emerald transition hover:bg-si-emerald hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-si-emerald">{c}</button>)}
            </div>
          )}
          {b?.lessonInfo && (
            <p className="mt-2 text-[11px] text-si-muted">Lesson: {b.lessonInfo.topic} · {b.lessonInfo.level}{b.lessonInfo.answered > 0 ? ` · ${b.lessonInfo.correct}/${b.lessonInfo.answered} correct` : ""}</p>
          )}
          {b?.notes?.map((n) => <p key={n} className="mt-2 rounded-lg bg-si-note px-3 py-1.5 text-xs text-si-note-ink">ⓘ {n}</p>)}
          {b?.sources && b.sources.length > 0 && (
            <details className="mt-2 text-xs text-si-muted">
              <summary className="cursor-pointer select-none font-medium text-si-body">Sources ({b.sources.length})</summary>
              <ul className="mt-1 list-disc space-y-0.5 pl-5">
                {b.sources.map((s, i) => <li key={`${s.label}-${i}`}>{SOURCE_LABEL[s.kind] ?? s.kind} — {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer nofollow" className="text-si-emerald underline">{s.label}</a> : s.label}{s.page ? `, p.${s.page}` : ""}</li>)}
              </ul>
            </details>
          )}
        </div>
        <button type="button" className="mt-1.5 inline-flex items-center gap-1 text-xs text-si-muted hover:text-si-ink"
          onClick={async () => { try { await navigator.clipboard.writeText(m.content); setCopied(true); setTimeout(() => setCopied(false), 1500); } catch { /* clipboard blocked */ } }}>
          <Copy size={12} aria-hidden /> {copied ? "Copied ✓" : "Copy answer"}
        </button>
      </div>
    </div>
  );
}
