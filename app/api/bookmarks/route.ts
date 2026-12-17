import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { apiUser } from "@/lib/auth";
import { MAX_BOOKMARKS, cleanBookmarkPath, cleanBookmarkTitle, titleFromPath } from "@/lib/bookmarks";
import { rateLimit, tooMany } from "@/lib/security/ratelimit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
const UNAVAILABLE = "Bookmarks are not available right now. Please try again soon.";

/** GET ?path=/states/kano → { signedIn, bookmarked }. GET with no path → { signedIn, bookmarks: [...] }. */
export async function GET(req: Request) {
  const user = await apiUser();
  if (!user) return json({ signedIn: false, bookmarked: false, bookmarks: [] });
  try {
    const raw = new URL(req.url).searchParams.get("path");
    if (raw !== null) {
      const path = cleanBookmarkPath(raw);
      if (!path) return json({ signedIn: true, bookmarked: false });
      const row = await prisma.bookmark.findUnique({ where: { profileId_path: { profileId: user.id, path } }, select: { id: true } });
      return json({ signedIn: true, bookmarked: Boolean(row) });
    }
    const bookmarks = await prisma.bookmark.findMany({ where: { profileId: user.id }, orderBy: { createdAt: "desc" }, take: MAX_BOOKMARKS, select: { path: true, title: true, createdAt: true } });
    return json({ signedIn: true, bookmarks });
  } catch (error) {
    console.error("Bookmarks read failed:", error);
    return json({ signedIn: true, bookmarked: false, bookmarks: [], error: UNAVAILABLE }, 503);
  }
}

/** POST { path, title } saves a page (saving it again just refreshes the title). */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return json({ error: "Sign in to bookmark pages." }, 401);
  const rl = rateLimit(`bookmark:${user.id}`, 60, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);

  const body = (await req.json().catch(() => null)) as { path?: unknown; title?: unknown } | null;
  const path = cleanBookmarkPath(body?.path);
  if (!path) return json({ error: "This page cannot be bookmarked." }, 400);
  const title = cleanBookmarkTitle(body?.title, titleFromPath(path));

  try {
    const existing = await prisma.bookmark.findUnique({ where: { profileId_path: { profileId: user.id, path } }, select: { id: true } });
    if (!existing && (await prisma.bookmark.count({ where: { profileId: user.id } })) >= MAX_BOOKMARKS) {
      return json({ error: `You can keep up to ${MAX_BOOKMARKS} bookmarks. Remove one first.` }, 409);
    }
    await prisma.bookmark.upsert({
      where: { profileId_path: { profileId: user.id, path } },
      update: { title },
      create: { profileId: user.id, path, title },
    });
    return json({ ok: true, bookmarked: true });
  } catch (error) {
    console.error("Bookmark save failed:", error);
    return json({ error: UNAVAILABLE }, 503);
  }
}

/** DELETE { path } removes a bookmark. */
export async function DELETE(req: Request) {
  const user = await apiUser();
  if (!user) return json({ error: "Sign in to manage bookmarks." }, 401);
  const rl = rateLimit(`bookmark:${user.id}`, 60, 60_000);
  if (!rl.ok) return tooMany(rl.resetAt);

  const body = (await req.json().catch(() => null)) as { path?: unknown } | null;
  const path = cleanBookmarkPath(body?.path);
  if (!path) return json({ error: "Invalid page." }, 400);
  try {
    await prisma.bookmark.deleteMany({ where: { profileId: user.id, path } });
    return json({ ok: true, bookmarked: false });
  } catch (error) {
    console.error("Bookmark delete failed:", error);
    return json({ error: UNAVAILABLE }, 503);
  }
}
