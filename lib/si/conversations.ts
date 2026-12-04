import { randomBytes } from "node:crypto";
import prisma from "@/lib/prisma";
import { parseLessonState } from "./teaching/state";
import type { LessonState } from "./teaching/types";
import { sanitizeBlocks, type ChatMessage, type ConversationSummary, type MessageBlocks } from "./blocks";
import { cleanTitle } from "./title";

/**
 * Persistence for SI conversations.
 *
 * OWNERSHIP. Every query below filters on `ownerKey`, so a conversation id alone is never enough to read or change one:
 *   "u:<Profile.id>"   signed-in user (Clerk) — follows them across devices
 *   "a:<random id>"    anonymous browser — random 192-bit id in an httpOnly cookie; works without accounts and is
 *                      unguessable, but is lost if the cookie is cleared. When the person later signs in, their anonymous
 *                      conversations are moved to their account (claimAnonymous).
 * No account system is invented: this reuses Clerk/Profile when enabled and degrades to the cookie when it is not.
 */
export const ANON_COOKIE = "geonaija_si";
const ANON_RE = /^[A-Za-z0-9_-]{32}$/;
export const MAX_CONVERSATIONS_PER_OWNER = 300;
export const MAX_MESSAGES_PER_CONVERSATION = 400;

export const newAnonId = () => randomBytes(24).toString("base64url");
export const isAnonId = (v: string | undefined | null): v is string => typeof v === "string" && ANON_RE.test(v);
export const ownerKeyFor = (userId: string | null, anonId: string | null): string | null => (userId ? `u:${userId}` : anonId ? `a:${anonId}` : null);

const toSummary = (c: { id: string; activity: string; title: string; updatedAt: Date; createdAt: Date }): ConversationSummary => ({
  id: c.id, activity: c.activity, title: c.title, updatedAt: c.updatedAt.toISOString(), createdAt: c.createdAt.toISOString(),
});

export const toMessage = (m: { id: string; role: string; content: string; blocks: unknown; createdAt: Date }): ChatMessage => ({
  id: m.id, role: m.role === "assistant" ? "assistant" : "user", content: m.content, blocks: sanitizeBlocks(m.blocks), createdAt: m.createdAt.toISOString(),
});

export async function listConversations(ownerKey: string, opts: { q?: string; limit?: number } = {}): Promise<ConversationSummary[]> {
  const q = opts.q?.trim().slice(0, 80);
  const rows = await prisma.siConversation.findMany({
    where: {
      ownerKey,
      ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { messages: { some: { content: { contains: q, mode: "insensitive" } } } }] } : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: Math.min(opts.limit ?? 60, 100),
    select: { id: true, activity: true, title: true, updatedAt: true, createdAt: true },
  });
  return rows.map(toSummary);
}

/** Returns the conversation only if `ownerKey` owns it; otherwise null (callers answer 404, never 403, so ids cannot be probed). */
export async function getConversation(ownerKey: string, id: string): Promise<{ conversation: ConversationSummary; messages: ChatMessage[] } | null> {
  const c = await prisma.siConversation.findFirst({
    where: { id, ownerKey },
    include: { messages: { orderBy: { createdAt: "asc" }, take: MAX_MESSAGES_PER_CONVERSATION } },
  });
  if (!c) return null;
  return { conversation: toSummary(c), messages: c.messages.map(toMessage) };
}

/** Recent turns for the model. Failed-answer placeholders are excluded so an error never becomes "context". */
export async function loadHistory(ownerKey: string, id: string, limit = 10): Promise<{ role: "user" | "assistant"; content: string }[]> {
  const c = await prisma.siConversation.findFirst({ where: { id, ownerKey }, select: { id: true } });
  if (!c) return [];
  const rows = await prisma.siMessage.findMany({ where: { conversationId: id }, orderBy: { createdAt: "desc" }, take: limit * 2 });
  return rows
    .filter((m) => !sanitizeBlocks(m.blocks)?.error)
    .slice(0, limit)
    .reverse()
    .map((m) => ({ role: m.role === "assistant" ? ("assistant" as const) : ("user" as const), content: m.content }));
}

/** The lesson in progress for a conversation: the newest assistant message that carries one. Null when there is none. */
export async function loadLessonState(ownerKey: string, id: string): Promise<LessonState | null> {
  const c = await prisma.siConversation.findFirst({ where: { id, ownerKey }, select: { id: true } });
  if (!c) return null;
  const rows = await prisma.siMessage.findMany({ where: { conversationId: id, role: "assistant" }, orderBy: { createdAt: "desc" }, take: 8, select: { blocks: true } });
  for (const r of rows) {
    const b = r.blocks as { lesson?: unknown } | null;
    const l = parseLessonState(b?.lesson);
    if (l) return l;
  }
  return null;
}

export async function countConversations(ownerKey: string): Promise<number> {
  return prisma.siConversation.count({ where: { ownerKey } });
}

export async function renameConversation(ownerKey: string, id: string, title: string): Promise<ConversationSummary | null> {
  const t = cleanTitle(title);
  if (!t) return null;
  const { count } = await prisma.siConversation.updateMany({ where: { id, ownerKey }, data: { title: t } });
  if (count === 0) return null;
  const c = await prisma.siConversation.findFirst({ where: { id, ownerKey } });
  return c ? toSummary(c) : null;
}

export async function deleteConversation(ownerKey: string, id: string): Promise<boolean> {
  const { count } = await prisma.siConversation.deleteMany({ where: { id, ownerKey } });
  return count > 0;
}

export async function createEmptyConversation(ownerKey: string, activity: string, title: string): Promise<ConversationSummary> {
  return toSummary(await prisma.siConversation.create({ data: { ownerKey, activity, title: cleanTitle(title) ?? "New conversation" } }));
}

export interface Turn {
  user: { content: string; blocks?: MessageBlocks };
  assistant: { content: string; blocks?: MessageBlocks };
}

/** Saves a finished question+answer pair atomically (creating the conversation on the first turn). Failed answers are never saved. */
export async function saveTurn(
  ownerKey: string,
  target: { id: string } | { activity: string; title: string },
  turn: Turn,
): Promise<{ conversation: ConversationSummary; user: ChatMessage; assistant: ChatMessage }> {
  const t0 = new Date();
  const t1 = new Date(t0.getTime() + 1); // distinct timestamps keep the order stable
  const msgs = [
    { role: "user", content: turn.user.content, blocks: (turn.user.blocks ?? undefined) as object | undefined, createdAt: t0 },
    { role: "assistant", content: turn.assistant.content, blocks: (turn.assistant.blocks ?? undefined) as object | undefined, createdAt: t1 },
  ];
  if ("id" in target) {
    const owned = await prisma.siConversation.findFirst({ where: { id: target.id, ownerKey }, select: { id: true } });
    if (!owned) throw new Error("NOT_FOUND");
    const c = await prisma.siConversation.update({
      where: { id: target.id },
      data: { updatedAt: t1, messages: { create: msgs } },
      include: { messages: { orderBy: { createdAt: "desc" }, take: 2 } },
    });
    const [a, u] = c.messages;
    return { conversation: toSummary(c), user: toMessage(u), assistant: toMessage(a) };
  }
  const c = await prisma.siConversation.create({
    data: { ownerKey, activity: target.activity, title: cleanTitle(target.title) ?? "New conversation", updatedAt: t1, messages: { create: msgs } },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  return { conversation: toSummary(c), user: toMessage(c.messages[0]), assistant: toMessage(c.messages[1]) };
}

/** After sign-in: move this browser's anonymous conversations into the account. Only the cookie holder can do this. */
export async function claimAnonymous(anonId: string, userId: string): Promise<number> {
  if (!isAnonId(anonId)) return 0;
  const { count } = await prisma.siConversation.updateMany({ where: { ownerKey: `a:${anonId}` }, data: { ownerKey: `u:${userId}` } });
  return count;
}
