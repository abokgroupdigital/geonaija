"use client";

import { useState } from "react";
import { FileText, Info, MapPin, Presentation, Sparkles } from "lucide-react";
import type { ActivityId } from "@/lib/si/activities";
import { CREATE_TEMPLATES, DATA_PROMPTS, EXAM_PROMPTS, EXPLORE_TOPICS, LEARN_PROMPTS, LEVELS, RESEARCH_PROMPTS, explorePrompt, tripPrompt, withLevel, type Level } from "@/lib/si/prompts";
import type { Env } from "./environments";

interface Props {
  env: Env;
  activity: ActivityId;
  states: string[];
  signedIn: boolean;
  /** Sends `prompt` in a NEW conversation of `activity`. */
  onAsk: (prompt: string, activity: ActivityId) => void;
}

const card = "rounded-2xl border border-si-line bg-si-surface p-4 sm:p-5";
const chip = "rounded-full border border-si-line bg-si-surface px-3 py-1.5 text-sm text-si-body transition hover:border-si-emerald hover:text-si-emerald";

/** What each environment shows under the hero. Different information hierarchy per environment, same GeoNaija look. */
export default function EnvPanel({ env, activity, states, signedIn, onAsk }: Props) {
  switch (env.id) {
    case "learn": return <Learn activity={activity} onAsk={onAsk} />;
    case "research": return <Research activity={activity} signedIn={signedIn} onAsk={onAsk} />;
    case "explore": return <Explore states={states} onAsk={onAsk} />;
    case "trip": return <Trip states={states} onAsk={onAsk} />;
    case "create": return <Create activity={activity} onAsk={onAsk} />;
  }
}

function Heading({ children, hint }: { children: React.ReactNode; hint?: string }) {
  return <div className="mb-3"><h3 className="font-editorial text-lg font-semibold text-si-ink">{children}</h3>{hint && <p className="text-sm text-si-muted">{hint}</p>}</div>;
}

function Learn({ activity, onAsk }: { activity: ActivityId; onAsk: Props["onAsk"] }) {
  const [level, setLevel] = useState<Level | null>(null);
  const prompts = activity === "exam" ? EXAM_PROMPTS : LEARN_PROMPTS;
  return (
    <section className={card} aria-label="Learning workspace">
      <Heading hint="Tell SI your level and it explains at that level, step by step, with every variable defined.">Study at your level</Heading>
      <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Your level">
        {LEVELS.map((l) => <button key={l} type="button" aria-pressed={level === l} onClick={() => setLevel(level === l ? null : l)} className={`${chip} ${level === l ? "!border-si-emerald !bg-si-soft font-semibold !text-si-emerald" : ""}`}>{l}</button>)}
      </div>
      <ul className="grid gap-2 sm:grid-cols-2">
        {prompts.map((t) => <li key={t}><button type="button" onClick={() => onAsk(withLevel(level, t), activity)} className="flex h-full w-full items-start gap-2 rounded-xl border border-si-line px-3 py-2.5 text-left text-sm text-si-body transition hover:border-si-emerald hover:bg-si-soft"><Sparkles size={15} className="mt-0.5 shrink-0 text-si-emerald" aria-hidden />{t}</button></li>)}
      </ul>
    </section>
  );
}

function Research({ activity, signedIn, onAsk }: { activity: ActivityId; signedIn: boolean; onAsk: Props["onAsk"] }) {
  const prompts = activity === "data" ? DATA_PROMPTS : RESEARCH_PROMPTS;
  return (
    <div className="grid gap-3 lg:grid-cols-[1.4fr_1fr]">
      <section className={card} aria-label="Research questions">
        <Heading hint="Structured answers that separate GeoNaija database facts from general knowledge.">Start with a question</Heading>
        <ul className="space-y-2">{prompts.map((t) => <li key={t}><button type="button" onClick={() => onAsk(t, activity)} className="flex w-full items-start gap-2 rounded-xl border border-si-line px-3 py-2.5 text-left text-sm text-si-body transition hover:border-si-emerald hover:bg-si-soft"><Sparkles size={15} className="mt-0.5 shrink-0 text-si-emerald" aria-hidden />{t}</button></li>)}</ul>
      </section>
      <section className={card} aria-label="Documents and citations">
        <Heading>Documents &amp; citations</Heading>
        <p className="flex gap-2 text-sm text-si-body"><FileText size={16} className="mt-0.5 shrink-0 text-si-emerald" aria-hidden />{signedIn ? "Use the Attach button to upload a PDF, DOCX, TXT or CSV, then ask about it." : "Sign in to upload documents and ask questions about them."}</p>
        <p className="mt-3 flex gap-2 text-sm text-si-muted"><Info size={16} className="mt-0.5 shrink-0" aria-hidden />References are listed only when SI actually used a source. It never invents citations.</p>
      </section>
    </div>
  );
}

function Explore({ states, onAsk }: { states: string[]; onAsk: Props["onAsk"] }) {
  const [state, setState] = useState<string>("");
  return (
    <section className={card} aria-label="Explore Nigeria">
      <Heading hint="Pick a state, then choose what you want to know.">Explore a state</Heading>
      <label className="sr-only" htmlFor="si-explore-state">State</label>
      <select id="si-explore-state" value={state} onChange={(e) => setState(e.target.value)} className="w-full rounded-xl border border-si-line bg-si-bg px-3 py-2.5 text-sm text-si-ink sm:w-72">
        <option value="">Choose a state…</option>
        {states.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <div className="mt-3 flex flex-wrap gap-2">
        {state && <button type="button" onClick={() => onAsk(explorePrompt(state), "explore")} className="inline-flex items-center gap-1.5 rounded-full bg-si-emerald px-4 py-1.5 text-sm font-semibold text-white"><MapPin size={14} aria-hidden /> Overview of {state}</button>}
        {EXPLORE_TOPICS.map((t) => <button key={t.label} type="button" disabled={!state} onClick={() => onAsk(t.prompt(state), "explore")} className={`${chip} disabled:cursor-not-allowed disabled:opacity-50`}>{t.label}</button>)}
      </div>
      {!state && <p className="mt-2 text-xs text-si-muted">Choose a state to enable the topic buttons.</p>}
    </section>
  );
}

function Trip({ states, onAsk }: { states: string[]; onAsk: Props["onAsk"] }) {
  const [state, setState] = useState("");
  const [days, setDays] = useState(4);
  const [budget, setBudget] = useState("");
  const [people, setPeople] = useState(1);
  const field = "w-full rounded-xl border border-si-line bg-si-bg px-3 py-2.5 text-sm text-si-ink";
  const amount = Number(budget.replace(/[^\d]/g, "")) || null;
  return (
    <section className={card} aria-label="Trip planner">
      <Heading hint="SI builds the itinerary; the budget table is calculated exactly, and prices are always labelled as estimates.">Plan your trip</Heading>
      <form onSubmit={(e) => { e.preventDefault(); if (state) onAsk(tripPrompt({ state, days, budget: amount, travellers: people }), "trip"); }} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-xs font-medium text-si-muted">Destination
          <select required value={state} onChange={(e) => setState(e.target.value)} className={`${field} mt-1`}><option value="">Choose a state…</option>{states.map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="text-xs font-medium text-si-muted">Days
          <input type="number" min={1} max={14} value={days} onChange={(e) => setDays(Number(e.target.value))} className={`${field} mt-1`} /></label>
        <label className="text-xs font-medium text-si-muted">Budget (₦, optional)
          <input inputMode="numeric" placeholder="300000" value={budget} onChange={(e) => setBudget(e.target.value)} className={`${field} mt-1`} /></label>
        <label className="text-xs font-medium text-si-muted">Travellers
          <input type="number" min={1} max={20} value={people} onChange={(e) => setPeople(Number(e.target.value))} className={`${field} mt-1`} /></label>
        <button disabled={!state} className="rounded-xl bg-si-emerald px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-si-forest-2 disabled:opacity-50 sm:col-span-2 lg:col-span-4 lg:justify-self-start">Build my itinerary</button>
      </form>
    </section>
  );
}

function Create({ activity, onAsk }: { activity: ActivityId; onAsk: Props["onAsk"] }) {
  const list = CREATE_TEMPLATES.filter((t) => t.activity === activity);
  return (
    <section className={card} aria-label="Creative workspace">
      <Heading hint="Outlines, structures and rehearsal for written work and talks.">Start from a template</Heading>
      <ul className="grid gap-2 sm:grid-cols-2">
        {list.map((t) => <li key={t.title}><button type="button" onClick={() => onAsk(t.prompt, t.activity)} className="flex h-full w-full items-start gap-3 rounded-xl border border-si-line px-3 py-3 text-left transition hover:border-si-emerald hover:bg-si-soft">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-si-soft text-si-emerald">{t.activity === "presentation" ? <Presentation size={16} aria-hidden /> : <FileText size={16} aria-hidden />}</span>
          <span><span className="block text-sm font-semibold text-si-ink">{t.title}</span><span className="block text-xs text-si-muted">{t.text}</span></span></button></li>)}
      </ul>
      <p className="mt-3 flex gap-2 text-xs text-si-muted"><Info size={14} className="mt-0.5 shrink-0" aria-hidden />Image generation is not available in GeoNaija SI yet.</p>
    </section>
  );
}
