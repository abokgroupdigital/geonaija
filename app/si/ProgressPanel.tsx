"use client";

import { useEffect, useState } from "react";
import { BookCheck, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";

interface Summary {
  trackProgress: boolean; level: string | null; current: { subject: string; topic: string } | null;
  completed: { subject: string; topic: string }[]; revision: { subject: string; topic: string; why: string }[];
  misunderstood: { subject: string; topic: string; notes: string[] }[]; scores: { subject: string; topic: string; percent: number; correct: number; attempts: number }[];
}
const label = (s: string) => s.replace(/_/g, " ");

/** The signed-in student's saved learning progress, with the two privacy controls: switch tracking off, erase everything. */
export default function ProgressPanel() {
  const [data, setData] = useState<Summary | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [version, setVersion] = useState(0);

  useEffect(() => {
    let live = true;
    fetch("/api/learning/progress", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("load"))))
      .then((d: Summary) => { if (live) { setData(d); setErr(null); } })
      .catch(() => { if (live) setErr("Your learning progress could not be loaded right now."); });
    return () => { live = false; };
  }, [version]);

  async function toggle(on: boolean) {
    setBusy(true);
    try { const r = await fetch("/api/learning/progress", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ trackProgress: on }) }); if (r.ok) setData(await r.json()); else setErr("Could not change this setting."); } catch { setErr("Could not change this setting."); }
    setBusy(false);
  }
  async function erase() {
    if (!confirm("Erase all your saved learning progress (topics, scores and mistakes)? Your conversations are not affected. This cannot be undone.")) return;
    setBusy(true);
    try { const r = await fetch("/api/learning/progress", { method: "DELETE" }); if (r.ok) setVersion((v) => v + 1); else setErr("Could not erase your progress."); } catch { setErr("Could not erase your progress."); }
    setBusy(false);
  }

  if (err && !data) return <p className="text-sm text-si-muted">{err}</p>;
  if (!data) return <p className="text-sm text-si-muted">Loading your progress…</p>;
  const empty = !data.current && !data.completed.length && !data.revision.length && !data.scores.length && !data.misunderstood.length;
  return (
    <section aria-label="Your learning progress" className="rounded-2xl border border-si-line bg-si-surface p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-editorial text-lg font-semibold text-si-ink"><BookCheck size={18} className="text-si-emerald" aria-hidden />Your learning progress</h3>
        <label className="flex items-center gap-2 text-xs font-semibold text-si-ink"><input type="checkbox" checked={data.trackProgress} disabled={busy} onChange={(e) => void toggle(e.target.checked)} />Save my progress</label>
      </div>
      <p className="mt-1 flex items-start gap-1.5 text-xs text-si-muted"><ShieldCheck size={14} className="mt-0.5 shrink-0" aria-hidden />{data.trackProgress ? "Only you can see this. It is used to pitch lessons at your level and revisit what you find hard." : "Progress saving is off: nothing new is stored and nothing stored is used. Lessons still work."}</p>
      {err && <p role="alert" className="mt-2 text-xs text-red-700">{err}</p>}
      {data.trackProgress && (empty ? <p className="mt-3 text-sm text-si-body">Start a lesson and your progress will appear here.</p> : (
        <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          {data.current && <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-si-muted">Learning now</dt><dd className="text-si-ink">{data.current.topic} <span className="text-si-muted">({label(data.current.subject)}{data.level ? `, ${data.level}` : ""})</span></dd></div>}
          {data.completed.length > 0 && <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-si-muted">Completed</dt><dd className="text-si-ink">{data.completed.slice(0, 5).map((c) => c.topic).join(", ")}</dd></div>}
          {data.revision.length > 0 && <div><dt className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-si-muted"><RotateCcw size={11} aria-hidden />To revise</dt><dd className="text-si-ink">{data.revision.map((c) => `${c.topic} (${c.why})`).join(", ")}</dd></div>}
          {data.misunderstood.length > 0 && <div><dt className="text-[11px] font-semibold uppercase tracking-wide text-si-muted">Often mixed up</dt><dd className="text-si-ink">{data.misunderstood.map((m) => `${m.topic}: ${m.notes[m.notes.length - 1]}`).join("; ")}</dd></div>}
          {data.scores.length > 0 && <div className="sm:col-span-2"><dt className="text-[11px] font-semibold uppercase tracking-wide text-si-muted">Recent scores</dt><dd className="mt-1 flex flex-wrap gap-1.5">{data.scores.map((s) => <span key={`${s.subject}-${s.topic}`} className="rounded-full border border-si-line bg-si-bg px-2.5 py-0.5 text-xs text-si-ink">{s.topic}: {s.percent}% <span className="text-si-muted">({s.correct}/{s.attempts})</span></span>)}</dd></div>}
        </dl>
      ))}
      <button type="button" onClick={() => void erase()} disabled={busy} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-300 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50"><Trash2 size={13} aria-hidden />Erase my learning data</button>
    </section>
  );
}
