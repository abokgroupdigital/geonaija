"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { PanelLeftClose, PanelLeftOpen, Pencil, Plus, Search, Settings, Trash2 } from "lucide-react";
import type { ActivityId } from "@/lib/si/activities";
import type { ConversationSummary } from "@/lib/si/blocks";
import { relativeTime } from "@/lib/si/relative-time";
import BrandMark from "@/app/components/geonaija/BrandMark";
import { ENVS, type EnvId } from "./environments";
import { ACTIVITY_ICON } from "./icons";
import { useNow } from "./useNow";

export interface SiUser { name: string; role: string; avatarUrl: string | null; isAdmin: boolean }

interface Props {
  activeEnv: EnvId | null;
  activeId: string | null;
  isNew: boolean;
  conversations: ConversationSummary[];
  loading: boolean;
  search: string;
  onSearch: (q: string) => void;
  onEnv: (e: EnvId) => void;
  onNew: () => void;
  onOpen: (id: string) => void;
  onRename: (id: string, title: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  user: SiUser | null;
  authAvailable: boolean;
  /** Desktop only: icon-only rail. The mobile drawer always shows the full sidebar. */
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

const RECENT_LIMIT = 6;

export default function Sidebar(p: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const editRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (editing) editRef.current?.select(); }, [editing]);
  async function commit(id: string) { const t = draft.trim(); setEditing(null); if (t) await p.onRename(id, t); }

  const searching = p.search.trim().length > 0;
  const visible = showAll || searching ? p.conversations : p.conversations.slice(0, RECENT_LIMIT);
  const now = useNow();
  const initials = (p.user?.name ?? "G").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

  if (p.collapsed) {
    return (
      <div className="flex h-full min-h-0 flex-col items-center gap-2 bg-si-forest py-4 text-white">
        <Link href="/" aria-label="GeoNaija home" className="flex h-11 w-11 items-center justify-center rounded-full border border-si-gold/60 bg-white"><BrandMark size={34} /></Link>
        <button type="button" onClick={p.onNew} aria-label="New conversation" title="New conversation" className="mt-2 flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 hover:bg-white/10"><Plus size={18} aria-hidden /></button>
        <nav aria-label="SI tools" className="mt-1 flex flex-col gap-1">
          {ENVS.map((e) => { const Icon = e.icon; const on = p.activeEnv === e.id && p.isNew; return (
            <button key={e.id} type="button" onClick={() => p.onEnv(e.id)} aria-label={e.label} title={e.label} aria-current={on ? "true" : undefined} className={`flex h-10 w-10 items-center justify-center rounded-xl text-si-gold transition ${on ? "bg-white/15 ring-1 ring-si-gold/40" : "bg-white/8 hover:bg-white/15"}`}><Icon size={18} strokeWidth={1.8} aria-hidden /></button>
          ); })}
        </nav>
        <div className="mt-auto flex flex-col items-center gap-2">
          <button type="button" onClick={p.onToggleCollapse} aria-label="Expand sidebar" title="Expand sidebar" className="flex h-9 w-9 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"><PanelLeftOpen size={18} aria-hidden /></button>
          {p.user?.avatarUrl
            /* eslint-disable-next-line @next/next/no-img-element */
            ? <img src={p.user.avatarUrl} alt={p.user.name} className="h-9 w-9 rounded-full object-cover" referrerPolicy="no-referrer" />
            : <span title={p.user?.name ?? "Guest"} className="flex h-9 w-9 items-center justify-center rounded-full bg-si-gold/90 text-xs font-bold text-si-forest">{initials}</span>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-si-forest text-white">
      <div className="flex shrink-0 items-start justify-between px-4 pb-3 pt-5">
        <Link href="/" className="flex items-center gap-3" aria-label="GeoNaija home">
          <span className="flex h-11 w-11 items-center justify-center rounded-full border border-si-gold/60 bg-white"><BrandMark size={34} /></span>
          <span><span className="block font-editorial text-xl font-semibold leading-tight">GeoNaija SI</span><span className="block text-xs text-white/70">System Intelligence</span></span>
        </Link>
        {p.onToggleCollapse && <button type="button" onClick={p.onToggleCollapse} aria-label="Collapse sidebar" title="Collapse sidebar" className="hidden rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white lg:block"><PanelLeftClose size={18} aria-hidden /></button>}
      </div>

      <div className="shrink-0 px-4 pt-3">
        
        <button type="button" onClick={p.onNew} aria-current={p.isNew && !p.activeEnv ? "true" : undefined}
          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-si-gold ${p.isNew && !p.activeEnv ? "border-si-leaf bg-si-emerald" : "border-si-leaf/60 bg-si-emerald/80 hover:bg-si-emerald"}`}>
          <span className="flex items-center gap-2"><Plus size={17} aria-hidden /> New Conversation</span>
        </button>
        <p className="pb-1 pt-4 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">SI Tools</p>
        <nav aria-label="SI environments" className="space-y-0.5">
          {ENVS.map((e) => { const Icon = e.icon; const on = p.activeEnv === e.id && p.isNew; return (
            <button key={e.id} type="button" onClick={() => p.onEnv(e.id)} aria-current={on ? "true" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition ${on ? "bg-white/12 ring-1 ring-si-gold/40" : "hover:bg-white/8"}`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-si-gold"><Icon size={18} strokeWidth={1.8} aria-hidden /></span>
              <span className="min-w-0"><span className="block text-sm font-medium">{e.label}</span><span className="block truncate text-xs text-white/60">{e.blurb}</span></span>
            </button>
          ); })}
        </nav>
      </div>

      <div className="mt-3 flex min-h-0 flex-1 flex-col overflow-hidden border-t border-white/10 px-4 pb-2 pt-3">
        <p className="shrink-0 pb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-white/55">Recent Conversations</p>
        <div className="relative mb-2 shrink-0">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/50" aria-hidden />
          <input type="search" value={p.search} onChange={(e) => p.onSearch(e.target.value)} placeholder="Search conversations" aria-label="Search conversations"
            className="w-full rounded-lg border border-white/15 bg-white/5 py-1.5 pl-8 pr-3 text-sm text-white placeholder:text-white/45 focus:border-si-gold/60 focus:outline-none" />
        </div>
        <ul className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1">
          {p.loading && p.conversations.length === 0 && <li className="px-2 py-2 text-xs text-white/55">Loading…</li>}
          {!p.loading && p.conversations.length === 0 && <li className="px-2 py-2 text-xs text-white/55">{searching ? "No conversations match your search." : "Your conversations will appear here and stay saved."}</li>}
          {visible.map((c) => {
            const Icon = ACTIVITY_ICON[c.activity as ActivityId] ?? ACTIVITY_ICON.ask;
            return (
              <li key={c.id} className={`group rounded-lg ${p.activeId === c.id ? "bg-white/12" : "hover:bg-white/8"}`}>
                {editing === c.id ? (
                  <input ref={editRef} value={draft} maxLength={80} aria-label="Conversation name" onChange={(e) => setDraft(e.target.value)} onBlur={() => commit(c.id)}
                    onKeyDown={(e) => { if (e.key === "Enter") void commit(c.id); if (e.key === "Escape") setEditing(null); }}
                    className="w-full rounded-lg border border-si-gold/60 bg-si-forest-2 px-2 py-1.5 text-sm text-white" />
                ) : confirmDel === c.id ? (
                  <div className="flex items-center gap-1 px-2 py-1.5 text-xs">
                    <span className="flex-1">Delete this conversation?</span>
                    <button type="button" onClick={async () => { setConfirmDel(null); await p.onDelete(c.id); }} className="rounded bg-red-600 px-2 py-1 font-semibold">Delete</button>
                    <button type="button" onClick={() => setConfirmDel(null)} className="rounded border border-white/25 px-2 py-1">Cancel</button>
                  </div>
                ) : (
                  <div className="flex items-center">
                    <button type="button" onClick={() => p.onOpen(c.id)} title={c.title} aria-current={p.activeId === c.id ? "true" : undefined} className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-2 text-left text-[13px]">
                      <Icon size={15} strokeWidth={1.8} className="shrink-0 text-white/60" aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{c.title}</span>
                      <span className="shrink-0 text-[11px] text-white/50 group-hover:hidden">{now ? relativeTime(c.updatedAt, now) : ""}</span>
                    </button>
                    <span className="hidden shrink-0 group-hover:flex">
                      <button type="button" aria-label={`Rename ${c.title}`} onClick={() => { setDraft(c.title); setEditing(c.id); }} className="p-1.5 text-white/60 hover:text-white"><Pencil size={13} aria-hidden /></button>
                      <button type="button" aria-label={`Delete ${c.title}`} onClick={() => setConfirmDel(c.id)} className="p-1.5 text-white/60 hover:text-red-400"><Trash2 size={13} aria-hidden /></button>
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {!searching && p.conversations.length > RECENT_LIMIT && (
          <button type="button" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll} className="mt-1 rounded-lg px-2 py-1.5 text-left text-xs font-semibold text-si-gold hover:bg-white/8">
            {showAll ? "Show fewer" : `View all conversations (${p.conversations.length})`}
          </button>
        )}
      </div>

      <div className="shrink-0 border-t border-white/10 px-4 py-3">
        <div className="flex items-center gap-3">
          {p.user?.avatarUrl
            /* eslint-disable-next-line @next/next/no-img-element */
            ? <img src={p.user.avatarUrl} alt="" className="h-10 w-10 rounded-full object-cover" referrerPolicy="no-referrer" />
            : <span aria-hidden className="flex h-10 w-10 items-center justify-center rounded-full bg-si-gold/90 text-sm font-bold text-si-forest">{initials}</span>}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{p.user?.name ?? "Guest"}</span>
            <span className="mt-0.5 inline-block rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-white/75">{p.user ? p.user.role : "Saved on this browser"}</span>
          </span>
          {p.user?.isAdmin
            ? <Link href="/admin" aria-label="Admin dashboard" className="rounded-lg p-2 text-white/70 hover:bg-white/10 hover:text-white"><Settings size={17} aria-hidden /></Link>
            : !p.user && p.authAvailable && <Link href="/sign-in" className="rounded-lg border border-white/25 px-2.5 py-1.5 text-xs font-semibold hover:bg-white/10">Sign in</Link>}
        </div>
      </div>
    </div>
  );
}
