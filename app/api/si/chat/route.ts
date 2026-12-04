import { z } from "zod";
import { apiUser } from "@/lib/auth";
import { createOrchestrator } from "@/lib/si";
import type { OrchestratorResult } from "@/lib/si/orchestrator";
import { usableModels } from "@/lib/si/config";
import { clientKey, rateLimit, tooMany } from "@/lib/security/ratelimit";
import { ACTIVITY_IDS, getActivity, type ActivityId } from "@/lib/si/activities";
import { resolveOwner } from "@/lib/si/owner";
import { countConversations, getConversation, loadHistory, loadLessonState, MAX_CONVERSATIONS_PER_OWNER, MAX_MESSAGES_PER_CONVERSATION, saveTurn } from "@/lib/si/conversations";
import { titleFromMessage } from "@/lib/si/title";
import { decodeImage } from "@/lib/si/upload-image";
import { sanitizeBlocks, type MessageBlocks } from "@/lib/si/blocks";
import type { LessonState } from "@/lib/si/teaching/types";

export const maxDuration = 60; // the router's own time budget (50s) is deliberately below this

const LEGACY_MODES = ["tutor", "stem", "research", "project", "travel", "knowledge", "coach"] as const;
const MODE_TO_ACTIVITY: Record<(typeof LEGACY_MODES)[number], ActivityId> = { tutor: "learn", stem: "data", research: "research", project: "project", travel: "trip", knowledge: "explore", coach: "presentation" };

const Body = z.object({
  message: z.string().trim().min(1).max(8000),
  /** New in the conversation workspace: which of the nine activities this conversation belongs to (only used to start one). */
  activity: z.enum(ACTIVITY_IDS).optional(),
  /** Existing conversation to continue. Its stored activity and history win over anything else in the request. */
  conversationId: z.string().regex(/^[a-z0-9]{20,36}$/i).optional(),
  /** Backwards compatible with the old single-window client. */
  mode: z.enum(LEGACY_MODES).optional(),
  documentIds: z.array(z.string().max(40)).max(10).optional(),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(4000) })).max(10).optional(),
  images: z.array(z.object({ name: z.string().max(120), mediaType: z.string().max(40), data: z.string().max(5_600_000) })).max(2).optional(),
});

export async function POST(req: Request) {
  const user = await apiUser();
  const rl = rateLimit(`chat:${clientKey(req, user?.id)}`, user ? 20 : 8, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request", details: parsed.error.issues.map((i) => i.message) }, { status: 400 });
  let modelCount = 0;
  try {
    modelCount = usableModels().length;
  } catch (error) {
    console.error("[GeoNaija SI] invalid AI configuration", error instanceof Error ? error.message : "Unknown configuration error");
    return Response.json({
      error: "GeoNaija SI has an invalid AI provider configuration. The site administrator should check the AI model settings in the server environment.",
      code: "AI_CONFIGURATION_INVALID",
    }, { status: 503 });
  }
  if (modelCount === 0) return Response.json({
    error: "GeoNaija SI is not connected to an AI model yet. The site administrator must configure an AI model name and its matching API key before chat can work.",
    code: "AI_NOT_CONFIGURED",
  }, { status: 503 });
  const { message, documentIds, images: rawImages } = parsed.data;

  // Pictures: validated by content (magic bytes), not by what the browser claims.
  const images = [];
  for (const im of rawImages ?? []) {
    const d = decodeImage(im.data);
    if (!d) return Response.json({ error: "Only PNG, JPEG or WebP images up to 4 MB can be attached." }, { status: 400 });
    images.push({ ...d, name: im.name });
  }

  // Persistence is the "conversation workspace" path; a request with neither conversationId nor activity is the legacy stateless one.
  const wantsPersistence = Boolean(parsed.data.conversationId || parsed.data.activity);
  let activity: ActivityId | undefined = parsed.data.activity ?? (parsed.data.mode ? MODE_TO_ACTIVITY[parsed.data.mode] : undefined);
  let ownerKey: string | null = null;
  let dbDown = false;
  let history = parsed.data.history;

  let lesson: LessonState | null = null;
  let persist = wantsPersistence;
  if (persist) {
    // Saving history is secondary to answering. If the database is unreachable or not migrated, these lookups used to
    // throw outside any handler and the browser got an unreadable HTTP 500 instead of an answer. Now the answer is still
    // generated and the person is told it was not saved. Real "not found" / "full" outcomes keep their own responses.
    try {
      const owner = await resolveOwner({ create: true });
      ownerKey = owner.ownerKey;
      if (!ownerKey) return Response.json({ error: "Could not identify this browser for saving conversations." }, { status: 400 });
      if (parsed.data.conversationId) {
        const existing = await getConversation(ownerKey, parsed.data.conversationId);
        if (!existing) return Response.json({ error: "Conversation not found" }, { status: 404 });
        if (existing.messages.length >= MAX_MESSAGES_PER_CONVERSATION) return Response.json({ error: "This conversation is full. Start a new one." }, { status: 409 });
        activity = existing.conversation.activity as ActivityId; // a conversation never changes activity
        history = await loadHistory(ownerKey, parsed.data.conversationId); // history comes from THIS conversation only
        lesson = await loadLessonState(ownerKey, parsed.data.conversationId); // the lesson in progress, with answer keys, never leaves the server
      } else {
        if ((await countConversations(ownerKey)) >= MAX_CONVERSATIONS_PER_OWNER) return Response.json({ error: "Conversation limit reached. Delete some old conversations first.", }, { status: 409 });
        history = [];
      }
    } catch (e) {
      console.error("[GeoNaija SI] conversation storage unavailable; answering without saving:", e instanceof Error ? e.message : e);
      persist = false; ownerKey = null; dbDown = true;
      history = parsed.data.history ?? [];
    }
  }

  let result: OrchestratorResult;
  try {
    result = await createOrchestrator().handle({
      message,
      userId: user?.id ?? null,
      documentIds: user ? documentIds : undefined, // documents are private: anonymous users can never reference them
      forceAgent: activity ? undefined : parsed.data.mode,
      activity,
      images: images.length ? images.map(({ mediaType, data }) => ({ mediaType, data })) : undefined,
      history,
      lesson,
    });
  } catch (error) {
    // Keep unexpected server failures observable in server logs without exposing internals to the browser.
    console.error("[GeoNaija SI] unhandled chat request failure", error instanceof Error ? error.message : "Unknown error");
    return Response.json({
      error: "GeoNaija SI could not complete this request because of an unexpected server error. Please try again. If it continues, contact the site administrator.",
      code: "SI_REQUEST_FAILED",
    }, { status: 500 });
  }

  const failed = result.status === "FAILED";
  const base = { answer: result.answer, status: result.status, task: result.classification.task, agent: result.classification.agent, sources: result.sources, verification: result.verification, blocks: sanitizeBlocks(result.blocks) };
  if (failed || !persist || !ownerKey) return Response.json(dbDown && !failed ? { ...base, saveError: "This answer could not be saved to your history right now." } : base, { status: failed ? 503 : 200 });

  // Save the finished pair. A failed answer is never saved, so history never contains error text the model could "learn" from.
  try {
    const userBlocks: MessageBlocks | undefined = images.length ? { attachments: images.map((i) => ({ name: i.name, mediaType: i.mediaType })) } : undefined;
    const saved = await saveTurn(
      ownerKey,
      parsed.data.conversationId ? { id: parsed.data.conversationId } : { activity: activity ?? "ask", title: titleFromMessage(message) },
      { user: { content: message, blocks: userBlocks }, assistant: { content: result.answer, blocks: result.blocks } },
    );
    return Response.json({ ...base, conversation: saved.conversation, messages: [saved.user, saved.assistant], activity: getActivity(saved.conversation.activity as ActivityId).id });
  } catch (e) {
    console.error("[GeoNaija SI] could not save conversation turn", e instanceof Error ? e.message : e);
    // The answer was generated: show it, and say plainly that it was not saved.
    return Response.json({ ...base, saveError: "This answer could not be saved to your history." });
  }
}
