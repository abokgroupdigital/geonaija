"use client";

import { useCallback, useEffect, useState } from "react";
import { GraduationCap } from "lucide-react";

interface Progress {
  tracking: boolean; level: string | null;
  topics: { subject: string; topic: string; percent: number; label: string; attempts: number; correct: number; due: boolean }[];
  completed: string[]; revision: string[]; weakSkills: string[];
}
const LEVEL = { beginner: "Beginner", elementary: "Elementary (JSS)", intermediate: "Intermediate (SSS)", advanced: "Advanced", exam: "Exam preparation" } as const;

/**
 * "My learning": what the tutor has recorded about the signed-in student, with the controls that keep it theirs:
 * switch tracking off, set their own level, or clear everything. Anonymous visitors are told that progress is not saved.
 */
export default function LearningPanel({ signedIn, refreshKey }: { signedIn: boolean; refreshKey: number }) {
  const [p, setP] = useState<Progress | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!signedIn) return;
    try { const r = await fetch("/api/si/learning", { cache: "no-store" }); if (r.ok) { setP(await r.json()); setErr(""); } else setErr("Could not load your progress."); } catch { setErr("Could not load your progress."); }
  }, [signedIn]);
  useEffect(() => { void load(); }, [load, refreshKey]);

  async function patch(body: { tracking?: boolean; level?: string | null }) {
    setBusy(true);
    try { const r = await fetch("/api/si/learning", { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); if (r.ok) setP(await r.json()); else setErr("Could not save that change."); } catch { setErr("Could not save that change."); }
    setBusy(false);
  }
  async function clear() {
    if (!window.confirm("Delete everything GeoNaija SI has recorded about your learning? This cannot be undone.")) return;
    setBusy(true);
    try { const r = await fetch("/api/si/learning", { method: "DELETE" }); if (r.ok) await load(); else setErr("Could not clear your progress."); } catch { setErr("Could not clear your progress."); }
    setBusy(false);
  }

  return (
    <section aria-label="My learning" className="rounded-2xl border border-si-line bg-si-surface p-4">
      <h2 className="flex items-center gap-2 font-editorial text-base font-semibold text-si-ink"><GraduationCap size={16} aria-hidden className="text-si-emerald" /> My Learning</h2>
      {!signedIn ? (
        <p className="mt-2 rounded-xl border border-dashed border-si-line p-3 text-xs leading-5 text-si-muted">Lessons work without an account, but your progress is only remembered after you sign in.</p>
      ) : !p ? (
        <p className="mt-2 text-xs text-si-muted" role="status">{err || "Loading…"}</p>
      ) : (
        <div className="mt-2 space-y-3 text-xs text-si-body">
          {err && <p role="alert" className="text-red-700">{err}</p>}
          {p.topics.length === 0 ? (
            <p className="rounded-xl border border-dashed border-si-line p-3 leading-5 text-si-muted">{p.tracking ? "Try “Teach me quadratic equations”. Your practice results will appear here." : "Progress tracking is off, so nothing is being recorded."}</p>
          ) : (
            <ul className="space-y-2">
              {p.topics.slice(0, 5).map((t) => (
                <li key={`${t.subject}-${t.topic}`}>
                  <div className="flex items-baseline justify-between gap-2"><span className="truncate font-medium text-si-ink">{t.topic}</span><span className="shrink-0 text-[11px] text-si-muted">{t.percent}% · {t.correct}/{t.attempts}</span></div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-si-line" role="progressbar" aria-valuenow={t.percent} aria-valuemin={0} aria-valuemax={100} aria-label={`${t.topic} mastery`}><div className="h-full rounded-full bg-si-emerald" style={{ width: `${t.percent}%` }} /></div>
                </li>
              ))}
            </ul>
          )}
          {p.revision.length > 0 && <p><span className="font-semibold text-si-ink">Time to revise:</span> {p.revision.join(", ")}</p>}
          {p.weakSkills.length > 0 && <p><span className="font-semibold text-si-ink">Often missed:</span> {p.weakSkills.slice(0, 3).join("; ")}</p>}
          {p.completed.length > 0 && <p><span className="font-semibold text-si-ink">Mastered:</span> {p.completed.join(", ")}</p>}

          <div className="space-y-2 border-t border-si-line pt-3">
            <label className="flex items-center justify-between gap-2"><span className="font-medium text-si-ink">My level</span>
              <select value={p.level ?? ""} disabled={busy} onChange={(e) => void patch({ level: e.target.value || null })} className="rounded-lg border border-si-line bg-white px-2 py-1 text-xs">
                <option value="">Let SI decide</option>
                {Object.entries(LEVEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
              </select>
            </label>
            <label className="flex items-center justify-between gap-2"><span className="font-medium text-si-ink">Save my progress</span>
              <input type="checkbox" checked={p.tracking} disabled={busy} onChange={(e) => void patch({ tracking: e.target.checked })} className="h-4 w-4 accent-emerald-700" aria-label="Save my learning progress" />
            </label>
            <p className="leading-4 text-si-muted">Only you can see this. Turn it off to stop recording, or delete everything below.</p>
            <button type="button" onClick={() => void clear()} disabled={busy} className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50">Clear my progress</button>
          </div>
        </div>
      )}
    </section>
  );
}
