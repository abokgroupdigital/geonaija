/**
 * Structured response format. Generation (server) and presentation (client) are separated by this contract:
 * the model writes Markdown text, the server attaches typed blocks, the client decides how to draw them.
 * Old messages without `blocks` still render (text only), so nothing stored earlier breaks.
 */
export interface ImageBlock {
  type: "image";
  /** https URL or /images/... path. Validated by imageUrlAllowed() before it is ever stored or rendered. */
  url: string;
  thumbUrl?: string;
  alt: string;
  caption: string;
  /** "Photographer / Wikimedia Commons" etc. Always present: no attribution, no image. */
  credit: string;
  license: string;
  sourceUrl: string;
  /** Where we found it: the approved GeoNaija photo library, or Wikimedia Commons. */
  origin: "geonaija" | "commons";
}

/** A diagram GeoNaija drew from numbers (never model-written markup). Shown through <img>, which cannot run scripts. */
export interface DiagramRef { alt: string; svg: string }
/** What the UI may know about the lesson in progress. The answer key is NOT part of it. */
export interface LessonInfo { topic: string; subject: string; level: string; answered: number; correct: number; awaitingAnswer: boolean }

export interface SourceRef { kind: string; label: string; page?: number; url?: string }

export interface MessageBlocks {
  images?: ImageBlock[];
  sources?: SourceRef[];
  /** Short honesty notes shown under the answer (not verified, live data not checked, ...). */
  notes?: string[];
  /** What kind of answer this was, so the UI can offer the right affordances. */
  task?: string;
  status?: "OK" | "FALLBACK_OK" | "UNCERTAIN" | "FAILED";
  /** An error placeholder: shown to the user, kept in history, but never fed back to the model as context. */
  error?: boolean;
  /** Images the user attached to this message (names only: pixels are not stored). */
  attachments?: { name: string; mediaType: string }[];
  /** Tutor: tap-to-answer letters for a multiple-choice question that is waiting for the student. */
  choices?: string[];
  /** Tutor: a graph or diagram drawn by GeoNaija. */
  diagram?: DiagramRef;
  lessonInfo?: LessonInfo;
  /**
   * SERVER ONLY. The full lesson state including answer keys (see lib/si/teaching). It is stored with the assistant message so a
   * lesson can continue, and is never copied by sanitizeBlocks(), so it can not reach the browser.
   */
  lesson?: import("./teaching/types").LessonState;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  blocks?: MessageBlocks | null;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  activity: string;
  title: string;
  updatedAt: string;
  createdAt: string;
}

/** Our own generated SVG only: no script, no event handlers, no links, no embedded images or foreign content. */
export function safeSvg(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 24_000 || !/^<svg[\s>]/.test(v)) return null;
  if (/<\s*(script|foreignObject|image|a|style|iframe|use)\b|\son[a-z]+\s*=|javascript:|href\s*=|xlink|data:/i.test(v)) return null;
  return v;
}

const HTTPS = /^https:\/\/[^\s]+$/i;
const OWN = /^\/images\/[\w\-./]+\.(jpe?g|png|webp|avif)$/i;

/** Defensive parse of stored JSON: anything malformed is dropped rather than rendered. */
export function sanitizeBlocks(raw: unknown): MessageBlocks | null {
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const out: MessageBlocks = {};
  const str = (v: unknown, max = 400) => (typeof v === "string" ? v.slice(0, max) : "");
  if (Array.isArray(r.images)) {
    out.images = r.images.flatMap((i): ImageBlock[] => {
      const o = i as Record<string, unknown>;
      const url = str(o?.url, 800);
      const sourceUrl = str(o?.sourceUrl, 800);
      if (!(HTTPS.test(url) || (OWN.test(url) && !url.includes("..")))) return [];
      if (!str(o.credit) || !str(o.caption)) return [];
      return [{ type: "image", url, thumbUrl: HTTPS.test(str(o.thumbUrl, 800)) ? str(o.thumbUrl, 800) : undefined, alt: str(o.alt) || str(o.caption), caption: str(o.caption), credit: str(o.credit), license: str(o.license, 80), sourceUrl: HTTPS.test(sourceUrl) ? sourceUrl : "", origin: o.origin === "geonaija" ? "geonaija" : "commons" }];
    }).slice(0, 6);
  }
  if (Array.isArray(r.sources)) out.sources = r.sources.flatMap((s): SourceRef[] => { const o = s as Record<string, unknown>; return str(o?.label) ? [{ kind: str(o.kind, 40), label: str(o.label), page: typeof o.page === "number" ? o.page : undefined, url: HTTPS.test(str(o.url, 800)) ? str(o.url, 800) : undefined }] : []; }).slice(0, 12);
  if (Array.isArray(r.notes)) out.notes = r.notes.filter((n): n is string => typeof n === "string").map((n) => n.slice(0, 400)).slice(0, 6);
  if (typeof r.task === "string") out.task = r.task.slice(0, 40);
  if (r.status === "OK" || r.status === "FALLBACK_OK" || r.status === "UNCERTAIN" || r.status === "FAILED") out.status = r.status;
  if (r.error === true) out.error = true;
  if (Array.isArray(r.attachments)) out.attachments = r.attachments.flatMap((a) => { const o = a as Record<string, unknown>; return str(o?.name, 120) ? [{ name: str(o.name, 120), mediaType: str(o.mediaType, 60) }] : []; }).slice(0, 4);
  if (Array.isArray(r.choices)) out.choices = r.choices.filter((c): c is string => typeof c === "string" && /^[A-H]$/.test(c)).slice(0, 8);
  const d = r.diagram as Record<string, unknown> | undefined;
  const svg = safeSvg(d?.svg);
  if (svg && str(d?.alt)) out.diagram = { alt: str(d?.alt, 400), svg };
  const li = r.lessonInfo as Record<string, unknown> | undefined;
  if (li && str(li.topic)) out.lessonInfo = { topic: str(li.topic, 120), subject: str(li.subject, 40), level: str(li.level, 20), answered: Math.max(0, Math.floor(Number(li.answered) || 0)), correct: Math.max(0, Math.floor(Number(li.correct) || 0)), awaitingAnswer: li.awaitingAnswer === true };
  return out;
}
