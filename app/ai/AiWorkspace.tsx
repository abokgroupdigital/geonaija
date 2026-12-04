"use client";

import Link from "next/link";
import { useRef, useState } from "react";

type Mode = "tutor" | "stem" | "research" | "project" | "travel" | "knowledge" | "coach" | undefined;
interface Source { kind: string; label: string; page?: number }
interface Msg { role: "user" | "assistant"; content: string; sources?: Source[]; note?: string }

const TILES: { emoji: string; label: string; mode: Mode; hint: string }[] = [
  { emoji: "🎓", label: "Learn", mode: "tutor", hint: "Teach me how photosynthesis works" },
  { emoji: "📚", label: "Study for an Exam", mode: "tutor", hint: "Help me prepare for JAMB Biology in 6 weeks" },
  { emoji: "🔬", label: "Research", mode: "research", hint: "How do I find a research gap in my topic?" },
  { emoji: "📝", label: "Work on a Project", mode: "project", hint: "Help me plan my final-year project on solar power" },
  { emoji: "🎤", label: "Prepare a Presentation", mode: "coach", hint: "Act as my examiner and ask me about my methodology" },
  { emoji: "📊", label: "Analyze Data", mode: "stem", hint: "How do I compare two groups' mean scores?" },
  { emoji: "🌍", label: "Explore Nigeria", mode: "knowledge", hint: "Tell me about Kaduna State" },
  { emoji: "✈️", label: "Plan a Trip", mode: "travel", hint: "Plan a 4-day trip around Lagos with ₦250,000" },
  { emoji: "🤖", label: "Ask GeoNaija AI", mode: undefined, hint: "Ask anything" },
];

export default function AiWorkspace({ signedIn, authAvailable }: { signedIn: boolean; authAvailable: boolean }) {
  const [mode, setMode] = useState<Mode>(undefined);
  const [hint, setHint] = useState("Ask anything");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [docs, setDocs] = useState<{ id: string; title: string }[]>([]);
  const [uploadMsg, setUploadMsg] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setMsgs((m) => [...m, { role: "user", content: message }]);
    setInput(""); setBusy(true);
    try {
      const res = await fetch("/api/ai/chat", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, mode, documentIds: docs.map((d) => d.id), history: msgs.slice(-6).map((m) => ({ role: m.role, content: m.content.slice(0, 1500) })) }),
      });
      const data = await res.json();
      if (!res.ok && !data.answer) throw new Error(data.error ?? "Request failed");
      setMsgs((m) => [...m, { role: "assistant", content: data.answer, sources: data.sources, note: data.status === "UNCERTAIN" ? "Not independently verified" : undefined }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "assistant", content: e instanceof Error ? e.message : "Something went wrong. Please try again." }]);
    } finally {
      setBusy(false);
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
    }
  }

  async function upload(file: File | undefined) {
    if (!file) return;
    setUploadMsg("Uploading…");
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch("/api/documents", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) { setDocs((d) => [...d, { id: data.document.id, title: data.document.title }]); setUploadMsg(`Added ${data.document.title} (${data.document.chunks} sections)`); }
    else setUploadMsg(data.error ?? "Upload failed");
  }

  return (
    <div className="mx-auto max-w-3xl p-4 sm:p-6">
      <h1 className="font-display text-2xl font-bold text-ink">What do you want to do?</h1>
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {TILES.map((t) => (
          <button key={t.label} onClick={() => { setMode(t.mode); setHint(t.hint); }} aria-pressed={hint === t.hint}
            className={`rounded-xl border p-3 text-left text-sm font-medium ${hint === t.hint ? "border-primary bg-mint text-primary" : "border-border bg-white text-ink"}`}>
            <span className="mr-1">{t.emoji}</span>{t.label}
          </button>
        ))}
      </div>

      <div className="mt-6 space-y-3" aria-live="polite">
        {msgs.map((m, i) => (
          <div key={i} className={`rounded-xl p-3 text-sm ${m.role === "user" ? "ml-8 bg-primary text-white" : "mr-4 border border-border bg-white text-body"}`}>
            <p className="whitespace-pre-wrap">{m.content}</p>
            {m.note && <p className="mt-2 text-xs text-amber-700">⚠ {m.note}</p>}
            {m.sources && m.sources.length > 0 && (
              <p className="mt-2 text-xs text-muted">Sources: {m.sources.map((s) => `${s.kind === "GEONAIJA_DATABASE" ? "GeoNaija" : s.kind === "USER_DOCUMENT" ? "Your document" : "External"} — ${s.label}${s.page ? ` p.${s.page}` : ""}`).join("; ")}</p>
            )}
          </div>
        ))}
        {busy && <p className="text-sm text-muted">Thinking…</p>}
        <div ref={endRef} />
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(input); }} className="sticky bottom-14 mt-4 flex gap-2 bg-page py-2 md:bottom-0">
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder={hint} maxLength={8000} aria-label="Your message"
          className="min-w-0 flex-1 rounded-xl border border-border bg-white px-4 py-3 text-sm" />
        <button disabled={busy || !input.trim()} className="rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Send</button>
      </form>

      <section className="mt-4 rounded-xl border border-border bg-white p-3 text-sm">
        <p className="font-medium text-ink">Your documents</p>
        {signedIn ? (
          <>
            <input type="file" accept=".pdf,.docx,.txt,.md,.csv" onChange={(e) => upload(e.target.files?.[0])} className="mt-2 block text-xs" />
            {uploadMsg && <p className="mt-1 text-xs text-muted">{uploadMsg}</p>}
            {docs.length > 0 && <p className="mt-1 text-xs text-muted">Asking about: {docs.map((d) => d.title).join(", ")}</p>}
          </>
        ) : (
          <p className="mt-1 text-xs text-muted">{authAvailable ? <>Sign in to upload PDFs, DOCX, TXT or CSV and ask questions about them. <Link href="/sign-in" className="text-primary underline">Sign in</Link></> : "Document upload needs accounts, which are not enabled on this server yet."}</p>
        )}
      </section>
      <p className="mt-3 text-xs text-muted">GeoNaija AI can make mistakes. For exams and projects, check important answers against your textbook or lecturer.</p>
    </div>
  );
}
