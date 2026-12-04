import { getCurrentUser } from "@/lib/auth";
import { usableModels, validateModelConfigs } from "@/lib/si/config";
import { createRouter } from "@/lib/si";
import { classifyAiError } from "@/lib/si/errors";
import prisma from "@/lib/prisma";
import { APP_VERSION } from "@/lib/version";
import { pickProvider, searchEnabled } from "@/lib/si/search";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

/**
 * Admin-only diagnostics for the AI providers. Reports configuration problems and (with ?ping=1) makes one tiny real
 * request per model, so "temporarily unavailable" can be diagnosed in seconds. Never returns a key.
 */
export async function GET(req: Request) {
  const user = await getCurrentUser().catch(() => null);
  if (!user || user.role !== "ADMIN") return Response.json({ error: "Not found" }, { status: 404 });
  const { issues, slots } = validateModelConfigs();
  const out: { version: string; slots: unknown[]; issues: unknown[]; usable: number; pings?: unknown[]; database?: unknown; search?: unknown } = { version: APP_VERSION, slots, issues, usable: usableModels().length };
  // "This answer could not be saved" in the chat means these tables are unreachable or not migrated: run `npm run db:migrate`.
  out.database = await prisma.siConversation.count().then(() => ({ conversations: "ok" }), (e: unknown) => ({ conversations: "unavailable", hint: "Run `npm run db:migrate` against this database (migration 20261126000000_si_conversations).", detail: e instanceof Error ? e.message.slice(0, 200) : "error" }));
  out.search = { enabled: searchEnabled(), provider: pickProvider() };
  if (new URL(req.url).searchParams.get("ping") === "1") {
    const router = createRouter();
    out.pings = await Promise.all(
      usableModels().map(async (m) => {
        const t = Date.now();
        try {
          await router.generateOnSlot(m.slot, { prompt: "Reply with the single word OK.", maxOutputTokens: 8, temperature: 0, timeoutMs: 12_000 });
          return { slot: m.slot, provider: m.provider, model: m.name, ok: true, latencyMs: Date.now() - t };
        } catch (e) {
          const c = classifyAiError(e);
          return { slot: m.slot, provider: m.provider, model: m.name, ok: false, kind: c.kind, detail: c.detail, latencyMs: Date.now() - t };
        }
      }),
    );
  }
  return Response.json(out);
}
