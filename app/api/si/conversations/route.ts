import { z } from "zod";
import { resolveOwner } from "@/lib/si/owner";
import { countConversations, createEmptyConversation, listConversations, MAX_CONVERSATIONS_PER_OWNER } from "@/lib/si/conversations";
import { ACTIVITY_IDS } from "@/lib/si/activities";
import { clientKey, rateLimit, tooMany } from "@/lib/security/ratelimit";

export const dynamic = "force-dynamic";

/** GET /api/si/conversations?q=  — this person's conversations, newest first; q searches titles and message text. */
export async function GET(req: Request) {
  const owner = await resolveOwner();
  if (!owner.ownerKey) return Response.json({ conversations: [], signedIn: owner.signedIn });
  const q = new URL(req.url).searchParams.get("q") ?? undefined;
  try {
    return Response.json({ conversations: await listConversations(owner.ownerKey, { q }), signedIn: owner.signedIn });
  } catch (e) {
    console.error("[GeoNaija SI] list conversations failed", e instanceof Error ? e.message : e);
    return Response.json({ error: "Conversation history is unavailable right now.", conversations: [] }, { status: 503 });
  }
}

const Create = z.object({ activity: z.enum(ACTIVITY_IDS), title: z.string().trim().max(80).optional() });

/** POST /api/si/conversations — optional explicit create (the chat endpoint also creates one on the first message). */
export async function POST(req: Request) {
  const owner = await resolveOwner({ create: true });
  const rl = rateLimit(`si-conv:${clientKey(req, owner.userId)}`, 30, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);
  const parsed = Create.safeParse(await req.json().catch(() => null));
  if (!parsed.success || !owner.ownerKey) return Response.json({ error: "Invalid request" }, { status: 400 });
  if ((await countConversations(owner.ownerKey)) >= MAX_CONVERSATIONS_PER_OWNER) return Response.json({ error: "Conversation limit reached. Delete some old conversations first." }, { status: 409 });
  const c = await createEmptyConversation(owner.ownerKey, parsed.data.activity, parsed.data.title ?? "New conversation");
  return Response.json({ conversation: c }, { status: 201 });
}
