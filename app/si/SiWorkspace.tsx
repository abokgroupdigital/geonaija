"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { UserButton } from "@clerk/nextjs";
import { Menu, Moon, PanelRight, Sun, X } from "lucide-react";
import type { PopularItem } from "@/lib/si/glance";
import { getActivity, isActivityId, type ActivityId } from "@/lib/si/activities";
import type { ChatMessage, ConversationSummary } from "@/lib/si/blocks";
import type { SiPageData } from "@/lib/si/glance";
import type { Suggestion } from "@/lib/si/prompts";
import BrandMark from "@/app/components/geonaija/BrandMark";
import InstallButton from "@/app/components/pwa/InstallButton";
import Composer from "./Composer";
import DiscoveryCards from "./DiscoveryCards";
import EnvPanel from "./EnvPanel";
import HowItHelps from "./HowItHelps";
import TrySuggestions from "./TrySuggestions";
import Hero from "./Hero";
import MessageView, { AiAvatar } from "./MessageView";
import RightPanel, { type DocItem } from "./RightPanel";
import Sidebar, { type SiUser } from "./Sidebar";
import { envForActivity, getEnv, type EnvId } from "./environments";

const LAST_KEY = "geonaija:si:last";
const THEME_KEY = "geonaija:si:theme";
const COLLAPSE_KEY = "geonaija:si:collapsed";

/** Time-of-day greeting, computed in the browser (the server cannot know the visitor's local time). */
const partOfDay = (h: number) => (h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening");
type Attachment = { name: string; mediaType: string; data: string };
interface Failure { text: string; retry: string }

/** Shrinks a photo in the browser (max 1600px, JPEG) so uploads stay small and fast on mobile data. */
async function toAttachment(file: File): Promise<Attachment | null> {
  if (!/^image\/(png|jpe?g|webp)$/i.test(file.type)) return null;
  const bmp = await createImageBitmap(file).catch(() => null);
  if (!bmp) return null;
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")?.drawImage(bmp, 0, 0, c.width, c.height);
  return { name: file.name.slice(0, 100), mediaType: "image/jpeg", data: c.toDataURL("image/jpeg", 0.85).split(",")[1] };
}

interface Props {
  authAvailable: boolean;
  visionAvailable: boolean;
  initialQuery?: string;
  user: SiUser | null;
  states: SiPageData["states"];
  glance: SiPageData["glance"];
  cards: SiPageData["cards"];
  popular: PopularItem[];
}

export default function SiWorkspace({ authAvailable, visionAvailable, initialQuery, user, states, glance, cards, popular }: Props) {
  const signedIn = Boolean(user);
  const [activity, setActivity] = useState<ActivityId>("ask");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [convs, setConvs] = useState<ConversationSummary[]>([]);
  const [listLoading, setListLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [opening, setOpening] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const [notice, setNotice] = useState("");
  const [leftOpen, setLeftOpen] = useState(false);
  const [rightOpen, setRightOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [hour, setHour] = useState<number | null>(null);
  const [docs, setDocs] = useState<{ id: string; title: string }[]>([]); // documents attached to this session's questions
  const [allDocs, setAllDocs] = useState<DocItem[]>([]); // the person's uploaded documents (Recent Activity)
  const [uploadMsg, setUploadMsg] = useState("");
  const [attach, setAttach] = useState<Attachment[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const searchSeq = useRef(0);

  const act = getActivity(activity);
  const env = envForActivity(activity);
  const empty = messages.length === 0 && !opening;
  const firstName = user?.name.split(/\s+/)[0];

  const refreshList = useCallback(async (q = "") => {
    const seq = ++searchSeq.current;
    try {
      const res = await fetch(`/api/si/conversations${q ? `?q=${encodeURIComponent(q)}` : ""}`, { cache: "no-store" });
      const data = await res.json();
      if (seq === searchSeq.current) setConvs(Array.isArray(data.conversations) ? data.conversations : []);
    } catch { /* history unavailable: chat still works */ }
    finally { if (seq === searchSeq.current) setListLoading(false); }
  }, []);

  const refreshDocs = useCallback(async () => {
    try {
      const res = await fetch("/api/documents", { cache: "no-store" });
      if (!res.ok) return;
      const d = await res.json();
      setAllDocs(Array.isArray(d.documents) ? d.documents : []);
    } catch { /* optional */ }
  }, []);

  const rememberUrl = (id: string | null) => {
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete("q");
      if (id) { u.searchParams.set("c", id); localStorage.setItem(LAST_KEY, id); } else { u.searchParams.delete("c"); localStorage.removeItem(LAST_KEY); }
      window.history.replaceState(null, "", u.toString());
    } catch { /* private mode: persistence still works through the server */ }
  };
  const scrollDown = () => setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }), 60);

  /** Open a fresh conversation of `a` (the previous one stays saved in Recent Conversations). */
  function startActivity(a: ActivityId) {
    setActivity(a); setActiveId(null); setMessages([]); setFailure(null); setNotice(""); setInput(""); setAttach([]);
    rememberUrl(null); setLeftOpen(false); setRightOpen(false);
    setTimeout(() => inputRef.current?.focus(), 50);
  }
  const startEnv = (id: EnvId) => startActivity(getEnv(id).defaultActivity);

  const openConversation = useCallback(async (id: string) => {
    setLeftOpen(false); setRightOpen(false); setOpening(true); setFailure(null); setNotice("");
    try {
      const res = await fetch(`/api/si/conversations/${id}`, { cache: "no-store" });
      if (!res.ok) { setNotice("That conversation could not be found."); rememberUrl(null); return; }
      const data = await res.json();
      const a = isActivityId(data.conversation.activity) ? data.conversation.activity : "ask";
      setActivity(a); setActiveId(id); setMessages(data.messages); setAttach([]); rememberUrl(id); scrollDown();
    } catch { setNotice("Could not load that conversation. Check your connection and try again."); }
    finally { setOpening(false); }
  }, []);

  /** Sends `text`. With `forceActivity`, it always starts a NEW conversation of that activity (cards, chips and planners do this). */
  async function send(text: string, forceActivity?: ActivityId) {
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true); setFailure(null); setNotice("");
    const startNew = forceActivity !== undefined;
    const useActivity = forceActivity ?? activity;
    const conversationId = startNew ? null : activeId;
    const images = attach;
    const temp: ChatMessage = { id: `tmp-${Date.now()}`, role: "user", content: message, createdAt: new Date().toISOString(), blocks: images.length ? { attachments: images.map((i) => ({ name: i.name, mediaType: i.mediaType })) } : null };
    if (startNew) { setActivity(useActivity); setActiveId(null); setMessages([temp]); } else setMessages((m) => [...m, temp]);
    setInput(""); setAttach([]); scrollDown();
    try {
      const res = await fetch("/api/si/chat", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ message, ...(conversationId ? { conversationId } : { activity: useActivity }), documentIds: docs.map((d) => d.id), images: images.length ? images : undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 404 && conversationId) { setMessages((m) => m.filter((x) => x.id !== temp.id)); setNotice("This conversation no longer exists. Start a new one."); return; }
      if (!res.ok || data.status === "FAILED") {
        // Nothing was saved for a failed answer, so "Try again" can safely resend without duplicating history.
        setMessages((m) => m.filter((x) => x.id !== temp.id));
        const fallbackError = res.status === 429
          ? "GeoNaija SI is receiving too many requests. Please wait a moment and try again."
          : res.status === 503
            ? "GeoNaija SI is temporarily unavailable. Check the message below or contact the site administrator if the problem continues."
            : res.status >= 500
              ? `GeoNaija SI encountered a server error (HTTP ${res.status}). Please try again; if it continues, contact the site administrator.`
              : `Your request could not be completed (HTTP ${res.status}). Please check it and try again.`;
        setFailure({ text: data.answer ?? data.error ?? fallbackError, retry: message });
        setInput(message);
        return;
      }
      if (data.conversation && data.messages) {
        const [u, a]: ChatMessage[] = data.messages;
        setMessages((m) => [...m.filter((x) => x.id !== temp.id), { ...u, blocks: u.blocks ?? temp.blocks }, a]);
        setActiveId(data.conversation.id); rememberUrl(data.conversation.id);
        setConvs((list) => [data.conversation, ...list.filter((c) => c.id !== data.conversation.id)]);
      } else {
        // Answer generated but not stored (e.g. database unavailable): still show it, honestly.
        setMessages((m) => [...m, { id: `a-${Date.now()}`, role: "assistant", content: data.answer, blocks: data.blocks ?? null, createdAt: new Date().toISOString() }]);
        if (data.saveError) setNotice(data.saveError);
      }
      scrollDown();
    } catch {
      setMessages((m) => m.filter((x) => x.id !== temp.id));
      setFailure({ text: "Could not reach GeoNaija SI. Check your connection and try again.", retry: message });
      setInput(message);
    } finally { setBusy(false); }
  }

  async function rename(id: string, title: string) {
    const res = await fetch(`/api/si/conversations/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title }) });
    if (res.ok) { const d = await res.json(); setConvs((l) => l.map((c) => (c.id === id ? d.conversation : c))); }
  }
  async function remove(id: string) {
    const res = await fetch(`/api/si/conversations/${id}`, { method: "DELETE" });
    if (res.ok) { setConvs((l) => l.filter((c) => c.id !== id)); if (id === activeId) startActivity("ask"); }
  }
  async function attachFiles(files: FileList | null) {
    if (!files) return;
    const out: Attachment[] = [];
    for (const f of Array.from(files).slice(0, 2)) { const a = await toAttachment(f); if (a) out.push(a); else setNotice("Only PNG, JPEG or WebP pictures can be attached."); }
    setAttach((cur) => [...cur, ...out].slice(0, 2));
  }
  async function upload(file: File | undefined) {
    if (!file) return;
    setUploadMsg("Uploading…");
    const fd = new FormData(); fd.append("file", file);
    const res = await fetch("/api/documents", { method: "POST", body: fd });
    const data = await res.json();
    if (res.ok) { setDocs((d) => [...d, { id: data.document.id, title: data.document.title }]); setUploadMsg(`Added ${data.document.title} (${data.document.chunks} sections)`); void refreshDocs(); }
    else setUploadMsg(data.error ?? "Upload failed");
  }

  /** Suggestion chip / card: send in a new conversation of the right activity, or just open the environment when more detail is needed. */
  function pick(s: Suggestion) { if (s.prompt) void send(s.prompt, s.activity); else startActivity(s.activity); }

  // First load: restore the last conversation (URL ?c= wins, then the one open last time), or start from a home-page search.
  const booted = useRef(false);
  useEffect(() => {
    if (booted.current) return;
    booted.current = true;
    setTimeout(() => void refreshList(), 0);
    if (signedIn) setTimeout(() => void refreshDocs(), 0);
    setTimeout(() => setHour(new Date().getHours()), 0);
    try { if (localStorage.getItem(THEME_KEY) === "dark") setTimeout(() => setDark(true), 0); } catch { /* ignore */ }
    try { if (localStorage.getItem(COLLAPSE_KEY) === "1") setTimeout(() => setCollapsed(true), 0); } catch { /* ignore */ }
    if (initialQuery) { setTimeout(() => void send(initialQuery), 0); return; }
    let id: string | null = null;
    try { id = new URL(window.location.href).searchParams.get("c") ?? localStorage.getItem(LAST_KEY); } catch { /* ignore */ }
    if (id && /^[a-z0-9]{20,36}$/i.test(id)) setTimeout(() => void openConversation(id), 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!booted.current) return;
    const t = setTimeout(() => void refreshList(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search, refreshList]);

  useEffect(() => {
    if (!leftOpen && !rightOpen) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Escape") { setLeftOpen(false); setRightOpen(false); } };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [leftOpen, rightOpen]);

  function toggleCollapsed() {
    setCollapsed((c) => { const n = !c; try { localStorage.setItem(COLLAPSE_KEY, n ? "1" : "0"); } catch { /* ignore */ } return n; });
  }
  function toggleTheme() {
    setDark((d) => { const n = !d; try { localStorage.setItem(THEME_KEY, n ? "dark" : "light"); } catch { /* ignore */ } return n; });
  }

  const composerProps = {
    value: input, onChange: setInput, onSubmit: () => void send(input), busy, visionAvailable, signedIn, authAvailable,
    onPickImages: attachFiles, onPickDocument: upload, attachments: attach, onRemoveAttachment: (i: number) => setAttach((l) => l.filter((_, j) => j !== i)),
    documents: docs, uploadMsg,
  };

  const sidebar = (
    <Sidebar activeEnv={env?.id ?? null} activeId={activeId} isNew={!activeId} conversations={convs} loading={listLoading} search={search} onSearch={setSearch}
      onEnv={startEnv} onNew={() => startActivity("ask")} onOpen={openConversation} onRename={rename} onDelete={remove} user={user} authAvailable={authAvailable} collapsed={collapsed} onToggleCollapse={toggleCollapsed} />
  );
  const drawerSidebar = (
    <Sidebar activeEnv={env?.id ?? null} activeId={activeId} isNew={!activeId} conversations={convs} loading={listLoading} search={search} onSearch={setSearch}
      onEnv={startEnv} onNew={() => startActivity("ask")} onOpen={openConversation} onRename={rename} onDelete={remove} user={user} authAvailable={authAvailable} />
  );
  const rightPanel = (
    <RightPanel conversations={convs} documents={allDocs} glance={glance} popular={popular} signedIn={signedIn} onOpen={openConversation} onAsk={(p) => void send(p.prompt, p.activity)} learningKey={messages.length} />
  );

  const title = activeId ? convs.find((c) => c.id === activeId)?.title : null;
  const greeting = hour === null ? (firstName ? `Welcome back, ${firstName}` : "Welcome to GeoNaija SI") : `${partOfDay(hour)}${firstName ? `, ${firstName}` : ""}!`;

  return (
    <div className={`si-root ${dark ? "si-dark" : ""} flex h-dvh min-h-[520px] overflow-hidden bg-si-bg text-si-body`}>
      <aside className={`hidden shrink-0 transition-[width] duration-200 lg:block ${collapsed ? "w-[76px]" : "w-[280px]"}`} aria-label="Workspace and conversations">{sidebar}</aside>

      {leftOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Workspace and conversations">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/55" onClick={() => setLeftOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[86%] max-w-[320px] shadow-2xl">{drawerSidebar}</aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-si-line bg-si-surface/80 px-3 py-2.5 backdrop-blur sm:px-5">
          <button type="button" className="rounded-lg border border-si-line p-2 text-si-body hover:bg-si-soft lg:hidden" onClick={() => setLeftOpen(true)} aria-label="Open workspace menu"><Menu size={18} aria-hidden /></button>
          <Link href="/" aria-label="GeoNaija home" className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-si-gold/50 bg-white sm:flex"><BrandMark size={30} /></Link>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold text-si-ink sm:text-lg">{title ?? greeting}{!title && firstName && <span aria-hidden> 👋</span>}</h1>
            <p className="truncate text-xs text-si-muted sm:text-sm">{title ? `${activity === "ask" ? "General conversation" : act.label} · GeoNaija SI` : "What would you like to explore about Nigeria today?"}</p>
          </div>
          <InstallButton iconOnly label="Install GeoNaija" className="rounded-lg p-2 text-si-body hover:bg-si-soft" />
          <button type="button" onClick={toggleTheme} aria-pressed={dark} aria-label={dark ? "Switch to light theme" : "Switch to dark theme"} className="rounded-lg p-2 text-si-body hover:bg-si-soft">{dark ? <Sun size={19} aria-hidden /> : <Moon size={19} aria-hidden />}</button>
          <button type="button" onClick={() => setRightOpen(true)} aria-label="Open tools and information panel" className="rounded-lg p-2 text-si-body hover:bg-si-soft xl:hidden"><PanelRight size={19} aria-hidden /></button>
          {signedIn && authAvailable ? <UserButton /> : !signedIn && authAvailable ? <Link href="/sign-in" className="rounded-lg border border-si-emerald px-3 py-1.5 text-sm font-semibold text-si-emerald hover:bg-si-soft">Sign in</Link> : null}
        </header>

        <div className="flex min-h-0 flex-1">
        <div className="flex min-w-0 flex-1 flex-col">
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden" aria-live="polite">
          <div className="mx-auto w-full max-w-5xl space-y-5 px-3 py-4 sm:px-5 sm:py-5">
            <Hero env={env} activity={activity} compact={!empty} composer={<Composer ref={inputRef} variant="hero" {...composerProps} />} onChip={pick} onMode={(a) => { setActivity(a); }} />

            {empty && env && <EnvPanel env={env} activity={activity} states={states} signedIn={signedIn} onAsk={(p, a) => void send(p, a)} />}


            {opening && <p className="text-sm text-si-muted">Opening conversation…</p>}
            {messages.length > 0 && <p className="text-center text-xs text-si-muted" aria-hidden>— {new Date(messages[0].createdAt).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })} —</p>}
            {messages.map((m, i) => <MessageView key={m.id} m={m} canChoose={i === messages.length - 1 && !busy} onChoose={(letter) => void send(letter)} />)}
            {busy && (
              <div className="flex items-center gap-3 text-sm text-si-muted" role="status">
                <AiAvatar size={30} />
                <span>GeoNaija SI is thinking<span className="ml-1 inline-flex gap-1" aria-hidden>{[0, 1, 2].map((i) => <i key={i} className="h-1.5 w-1.5 animate-bounce rounded-full bg-si-emerald" style={{ animationDelay: `${i * 0.15}s` }} />)}</span></span>
              </div>
            )}
            {failure && (
              <div role="alert" className="rounded-xl border border-red-300/60 bg-red-50 p-3 text-sm text-red-800">
                <p>{failure.text}</p>
                <button type="button" onClick={() => void send(failure.retry)} disabled={busy} className="mt-2 rounded-lg bg-red-700 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50">Try again</button>
              </div>
            )}
            {notice && <p role="status" className="rounded-lg bg-si-note px-3 py-2 text-xs text-si-note-ink">{notice}</p>}

            {empty && !env && (
              <>
                <TrySuggestions onPick={pick} />
                <DiscoveryCards cards={cards} onAsk={(prompt) => void send(prompt, "explore")} />
                <HowItHelps />
                <p className="pb-2 text-center text-[11px] text-si-muted">GeoNaija SI can make mistakes. Please verify important information.</p>
              </>
            )}
            <div ref={endRef} />
          </div>
        </div>

        {!empty && (
          <div className="border-t border-si-line bg-si-bg px-3 pb-3 pt-3 sm:px-5">
            <div className="mx-auto max-w-4xl">
              <Composer ref={inputRef} variant="dock" {...composerProps} />
              <p className="mt-2 text-center text-[11px] text-si-muted">GeoNaija SI can make mistakes. Always verify important information.</p>
            </div>
          </div>
        )}
      </div>

      <aside className="hidden w-[320px] shrink-0 bg-si-bg xl:block" aria-label="SI tools and information">{rightPanel}</aside>
        </div>
      </div>
      {rightOpen && (
        <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="SI tools and information">
          <button type="button" aria-label="Close panel" className="absolute inset-0 bg-black/55" onClick={() => setRightOpen(false)} />
          <aside className="absolute inset-y-0 right-0 w-[90%] max-w-[360px] bg-si-bg shadow-2xl">
            <button type="button" onClick={() => setRightOpen(false)} aria-label="Close panel" className="absolute right-3 top-3 z-10 rounded-lg p-1.5 text-si-body hover:bg-si-soft"><X size={18} aria-hidden /></button>
            {rightPanel}
          </aside>
        </div>
      )}
    </div>
  );
}
