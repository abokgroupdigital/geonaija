import { test } from "node:test";
import assert from "node:assert/strict";

/**
 * Conversation isolation (brief tests G, H, M) against an in-memory stand-in for Prisma that implements the filters the
 * store relies on. The store's safety comes from always putting ownerKey in the WHERE clause; this proves it does.
 * (A real-database run is listed as NOT executed in the report: no database is available in the build sandbox.)
 */
interface Conv { id: string; ownerKey: string; activity: string; title: string; createdAt: Date; updatedAt: Date }
interface Msg { id: string; conversationId: string; role: string; content: string; blocks: unknown; createdAt: Date }
const convs: Conv[] = []; const msgs: Msg[] = []; let n = 0;
const id = () => `c${String(++n).padStart(24, "0")}`;
const matches = (c: Conv, w: Record<string, unknown> = {}): boolean => {
  if (w.id && c.id !== w.id) return false;
  if (w.ownerKey && c.ownerKey !== w.ownerKey) return false;
  const or = w.OR as { title?: { contains: string }; messages?: { some: { content: { contains: string } } } }[] | undefined;
  if (or) return or.some((o) => (o.title ? c.title.toLowerCase().includes(o.title.contains.toLowerCase()) : msgs.some((m) => m.conversationId === c.id && m.content.toLowerCase().includes(o.messages!.some.content.contains.toLowerCase()))));
  return true;
};
const withMsgs = (c: Conv, inc?: { messages?: { orderBy?: { createdAt: "asc" | "desc" }; take?: number } }) => {
  if (!inc?.messages) return c;
  let m = msgs.filter((x) => x.conversationId === c.id).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  if (inc.messages.orderBy?.createdAt === "desc") m = m.reverse();
  return { ...c, messages: m.slice(0, inc.messages.take ?? 1e9) };
};
const addMsgs = (cid: string, list: { role: string; content: string; blocks?: unknown; createdAt: Date }[]) => list.forEach((m) => msgs.push({ id: id(), conversationId: cid, blocks: null, ...m }));
(globalThis as unknown as { prisma: unknown }).prisma = {
  siConversation: {
    findMany: async (a: { where: Record<string, unknown>; take?: number }) => convs.filter((c) => matches(c, a.where)).sort((x, y) => y.updatedAt.getTime() - x.updatedAt.getTime()).slice(0, a.take),
    findFirst: async (a: { where: Record<string, unknown>; include?: never }) => { const c = convs.find((x) => matches(x, a.where)); return c ? withMsgs(c, (a as { include?: never }).include) : null; },
    count: async (a: { where: Record<string, unknown> }) => convs.filter((c) => matches(c, a.where)).length,
    create: async (a: { data: Omit<Conv, "id" | "createdAt"> & { messages?: { create: never[] }; updatedAt?: Date }; include?: never }) => {
      const c: Conv = { id: id(), ownerKey: a.data.ownerKey, activity: a.data.activity, title: a.data.title, createdAt: new Date(), updatedAt: a.data.updatedAt ?? new Date() };
      convs.push(c); if (a.data.messages) addMsgs(c.id, a.data.messages.create); return withMsgs(c, a.include);
    },
    update: async (a: { where: { id: string }; data: { updatedAt: Date; messages: { create: never[] } }; include?: never }) => {
      const c = convs.find((x) => x.id === a.where.id)!; c.updatedAt = a.data.updatedAt; addMsgs(c.id, a.data.messages.create); return withMsgs(c, a.include);
    },
    updateMany: async (a: { where: Record<string, unknown>; data: Partial<Conv> }) => { const hit = convs.filter((c) => matches(c, a.where)); hit.forEach((c) => Object.assign(c, a.data)); return { count: hit.length }; },
    deleteMany: async (a: { where: Record<string, unknown> }) => { const hit = convs.filter((c) => matches(c, a.where)); hit.forEach((c) => { convs.splice(convs.indexOf(c), 1); for (let i = msgs.length - 1; i >= 0; i--) if (msgs[i].conversationId === c.id) msgs.splice(i, 1); }); return { count: hit.length }; },
  },
  siMessage: { findMany: async (a: { where: { conversationId: string }; take: number }) => msgs.filter((m) => m.conversationId === a.where.conversationId).sort((x, y) => y.createdAt.getTime() - x.createdAt.getTime()).slice(0, a.take) },
};

const S = import("@/lib/si/conversations");
const turn = (q: string, a: string, blocks?: object) => ({ user: { content: q }, assistant: { content: a, blocks } });

test("G/H: independent conversations per activity; each restores its own messages and the others are untouched", async () => {
  const s = await S;
  const trip = await s.saveTurn("u:alice", { activity: "trip", title: "Four-Day Taraba Trip" }, turn("Plan Taraba", "Day 1…"));
  const maths = await s.saveTurn("u:alice", { activity: "learn", title: "Area of a circle" }, turn("Explain area of a circle", "A = πr²"));
  await new Promise((r) => setTimeout(r, 5)); // distinct millisecond so "most recent" is unambiguous
  await s.saveTurn("u:alice", { id: trip.conversation.id }, turn("Make day 2 cheaper", "Done"));
  const t = await s.getConversation("u:alice", trip.conversation.id);
  const m = await s.getConversation("u:alice", maths.conversation.id);
  assert.deepEqual(t!.messages.map((x) => x.content), ["Plan Taraba", "Day 1…", "Make day 2 cheaper", "Done"]);
  assert.deepEqual(m!.messages.map((x) => x.content), ["Explain area of a circle", "A = πr²"]);
  assert.equal(t!.conversation.activity, "trip"); assert.equal(m!.conversation.activity, "learn");
  assert.ok(!t!.messages.some((x) => x.content.includes("circle")), "no mixing");
  const hist = await s.loadHistory("u:alice", maths.conversation.id);
  assert.deepEqual(hist.map((h) => h.content), ["Explain area of a circle", "A = πr²"]);
  const list = await s.listConversations("u:alice");
  assert.equal(list[0].id, trip.conversation.id, "most recently updated first");
});
test("M: another user (or browser) can never read, list, search, rename, delete or continue someone else's conversation", async () => {
  const s = await S;
  const mine = await s.saveTurn("u:alice", { activity: "ask", title: "Secret plan" }, turn("my private question", "private answer"));
  const cid = mine.conversation.id;
  assert.equal(await s.getConversation("u:bob", cid), null);
  assert.equal(await s.getConversation("a:" + "x".repeat(32), cid), null);
  assert.deepEqual(await s.loadHistory("u:bob", cid), []);
  assert.equal((await s.listConversations("u:bob", { q: "private" })).length, 0);
  assert.equal(await s.renameConversation("u:bob", cid, "hacked"), null);
  assert.equal(await s.deleteConversation("u:bob", cid), false);
  await assert.rejects(s.saveTurn("u:bob", { id: cid }, turn("x", "y")), /NOT_FOUND/);
  assert.equal((await s.getConversation("u:alice", cid))!.conversation.title, "Secret plan");
});
test("rename, search (title and message text) and delete work for the owner", async () => {
  const s = await S;
  const c = await s.saveTurn("u:carol", { activity: "research", title: "Minerals" }, turn("Explain Nigeria's mineral resources", "Lithium in Nasarawa"));
  assert.equal((await s.renameConversation("u:carol", c.conversation.id, "  Nigerian Mineral Resources  "))!.title, "Nigerian Mineral Resources");
  assert.equal((await s.listConversations("u:carol", { q: "mineral resources" })).length, 1);
  assert.equal((await s.listConversations("u:carol", { q: "lithium" })).length, 1, "finds text inside messages");
  assert.equal((await s.listConversations("u:carol", { q: "zzz-none" })).length, 0);
  assert.equal(await s.deleteConversation("u:carol", c.conversation.id), true);
  assert.equal(await s.getConversation("u:carol", c.conversation.id), null);
});
test("error placeholders are kept out of the model's history", async () => {
  const s = await S;
  const c = await s.saveTurn("u:dave", { activity: "ask", title: "t" }, turn("q1", "a1"));
  await s.saveTurn("u:dave", { id: c.conversation.id }, turn("q2", "GeoNaija SI is temporarily unavailable", { error: true }));
  const h = await s.loadHistory("u:dave", c.conversation.id);
  assert.ok(!h.some((x) => /temporarily unavailable/.test(x.content)));
});
test("signing in moves this browser's anonymous conversations to the account (and only those)", async () => {
  const s = await S;
  const anon = "k".repeat(32);
  const a = await s.saveTurn(`a:${anon}`, { activity: "learn", title: "anon chat" }, turn("hello", "hi"));
  await s.saveTurn("a:" + "z".repeat(32), { activity: "learn", title: "someone else's" }, turn("x", "y"));
  assert.equal(await s.claimAnonymous(anon, "erin"), 1);
  assert.ok(await s.getConversation("u:erin", a.conversation.id));
  assert.equal(await s.claimAnonymous("not-a-valid-id", "erin"), 0);
});
