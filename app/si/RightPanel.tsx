"use client";

import { NIGERIA_POPULATION } from "@/lib/state-facts";
import Link from "next/link";
import { ChevronRight, FileText, Gem, GraduationCap, MapPin, MessageSquare, Wheat, type LucideIcon } from "lucide-react";
import { relativeTime, formatBytes } from "@/lib/si/relative-time";
import { ACTIVITIES, type ActivityId } from "@/lib/si/activities";
import type { ConversationSummary } from "@/lib/si/blocks";
import type { PopularItem } from "@/lib/si/glance";
import { ACTIVITY_ICON } from "./icons";
import { useNow } from "./useNow";
import LearningPanel from "./LearningPanel";

export interface Glance { states: number; population: number | null; landAreaKm2: number | null }
export interface DocItem { id: string; title: string; mimeType: string; sizeBytes: number; createdAt: string }

const LGAS = 774; // 1999 Constitution of Nigeria (as amended), First Schedule: 774 local government areas (incl. the six FCT area councils)
const POP_ICON: Record<PopularItem["icon"], LucideIcon> = { mineral: Gem, tourism: MapPin, university: GraduationCap, agriculture: Wheat };
const kind = (mime: string) => (/pdf/.test(mime) ? "PDF" : /word|docx/.test(mime) ? "Doc" : /csv/.test(mime) ? "CSV" : "File");
const fmt = (n: number) => n.toLocaleString("en-NG");

const Heading = ({ children }: { children: React.ReactNode }) => <h2 className="font-editorial text-base font-semibold text-si-ink">{children}</h2>;
const Box = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <section aria-label={label} className="rounded-2xl border border-si-line bg-si-surface p-4">{children}</section>
);

/**
 * Right-hand information column (no duplicate navigation). Every number is from GeoNaija's own records or the
 * Constitution; a figure that is not available is left out, never estimated. Recent Activity is the signed-in
 * person's own conversations and documents only.
 */
export default function RightPanel({ conversations, documents, glance, popular, signedIn, onOpen, onAsk, learningKey = 0 }: {
  conversations: ConversationSummary[]; documents: DocItem[]; glance: Glance; popular: PopularItem[]; signedIn: boolean; learningKey?: number;
  onOpen: (id: string) => void; onAsk: (p: PopularItem) => void;
}) {
  const now = useNow();
  const activity = [
    ...conversations.slice(0, 6).map((c) => ({ key: `c${c.id}`, at: c.updatedAt, type: "conversation" as const, c })),
    ...documents.slice(0, 6).map((d) => ({ key: `d${d.id}`, at: d.createdAt, type: "document" as const, d })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 4);

  const tiles: { value: string; label: string }[] = [
    { value: String(glance.states), label: "States + FCT" },
    { value: String(LGAS), label: "LGAs" },
    ...(glance.population ? [{ value: NIGERIA_POPULATION.display, label: "Population (est.)" }] : []),
    ...(glance.landAreaKm2 ? [{ value: `${fmt(Math.round(glance.landAreaKm2))} km²`, label: "Land area" }] : []),
  ];

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto p-4">
      <Box label="Nigeria at a glance">
        <div className="flex items-center justify-between"><Heading>Nigeria at a Glance</Heading><Link href="/states" className="inline-flex items-center gap-0.5 text-xs font-semibold text-si-emerald hover:underline">View all <ChevronRight size={13} aria-hidden /></Link></div>
        <dl className="mt-3 grid grid-cols-2 gap-2">
          {tiles.map((t) => (
            <div key={t.label} className="flex flex-col-reverse rounded-xl border border-si-line bg-si-bg px-2 py-3 text-center"><dt className="text-[11px] text-si-muted">{t.label}</dt><dd className="font-editorial text-lg font-semibold leading-tight text-si-ink">{t.value}</dd></div>
          ))}
        </dl>
        <p className="mt-3 text-[10px] leading-4 text-si-muted">LGAs: 1999 Constitution (as amended), First Schedule. Population and land area: totals of GeoNaija&rsquo;s state records (2006 census, the latest national census; later figures are estimates).</p>
      </Box>

      <Box label="Popular this week">
        <Heading>Popular This Week</Heading>
        <ul className="mt-2 divide-y divide-si-line">
          {popular.map((p) => { const I = POP_ICON[p.icon]; return (
            <li key={p.label}><button type="button" onClick={() => onAsk(p)} className="group flex w-full items-center gap-3 py-2.5 text-left transition">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-si-forest text-si-gold"><I size={18} aria-hidden /></span>
              <span className="min-w-0 flex-1 text-[13px] font-medium leading-snug text-si-ink group-hover:text-si-emerald">{p.label}</span>
              <ChevronRight size={15} aria-hidden className="shrink-0 text-si-muted" />
            </button></li>
          ); })}
        </ul>
      </Box>

      <LearningPanel signedIn={signedIn} refreshKey={learningKey} />

      <Box label="Recent activity">
        <Heading>Recent Activity</Heading>
        {activity.length === 0 ? (
          <p className="mt-2 rounded-xl border border-dashed border-si-line p-3 text-xs leading-5 text-si-muted">{signedIn ? "Your conversations and uploaded documents will appear here." : "Your recent conversations on this browser will appear here. Sign in to also see your documents."}</p>
        ) : (
          <ul className="mt-2 divide-y divide-si-line">
            {activity.map((a) => a.type === "conversation" ? (
              <li key={a.key}><button type="button" onClick={() => onOpen(a.c.id)} className="flex w-full items-center gap-3 py-2 text-left hover:text-si-emerald">
                {(() => { const I = ACTIVITY_ICON[a.c.activity as ActivityId] ?? MessageSquare; return <I size={16} className="shrink-0 text-si-emerald" aria-hidden />; })()}
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-si-ink">{a.c.title}</span><span className="block text-[11px] text-si-muted">{ACTIVITIES.find((x) => x.id === a.c.activity)?.label ?? "Conversation"}</span></span>
                <span className="shrink-0 text-[11px] text-si-muted">{now ? relativeTime(a.at, now) : ""}</span>
              </button></li>
            ) : (
              <li key={a.key} className="flex items-center gap-3 py-2"><FileText size={16} className="shrink-0 text-si-emerald" aria-hidden />
                <span className="min-w-0 flex-1"><span className="block truncate text-[13px] font-medium text-si-ink">{a.d.title}</span><span className="block text-[11px] text-si-muted">{kind(a.d.mimeType)} · {formatBytes(a.d.sizeBytes)}</span></span>
                <span className="shrink-0 text-[11px] text-si-muted">{now ? relativeTime(a.at, now) : ""}</span></li>
            ))}
          </ul>
        )}
      </Box>
    </div>
  );
}
