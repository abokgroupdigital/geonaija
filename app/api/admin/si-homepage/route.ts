import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { audit } from "@/lib/updater/store";
import { isHomepageCategory } from "@/lib/si/homepage-assets";
import { removeImage, saveAsset, type Result } from "@/lib/si/homepage-admin";
import { liveDeps } from "@/lib/si/homepage-db";
import { MAX_IMAGE_BYTES } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Server-side authorisation: hiding a button is never the security measure. Only a signed-in ADMIN passes. */
async function admin() {
  const u = await apiUser();
  if (!u) return { error: json({ error: "Sign in as an administrator." }, 401) } as const;
  if (u.role !== "ADMIN") return { error: json({ error: "Only administrators can change the homepage." }, 403) } as const;
  return { user: u } as const;
}
const reply = (r: Result) => (r.ok ? json({ ok: true, message: r.message, imageUrl: r.imageUrl }) : json({ error: r.error }, r.status));
const done = () => revalidatePath("/si");

/** Save text, upload or replace the picture: multipart form with `category`, the text fields and an optional `file`. */
export async function POST(req: Request) {
  try {
  const a = await admin(); if ("error" in a) return a.error;
  const declared = Number(req.headers.get("content-length") ?? 0);
  if (declared > MAX_IMAGE_BYTES + 200_000) return json({ error: `The image is larger than ${MAX_IMAGE_BYTES / 1024 / 1024} MB. Resize it first.` }, 413);
  let fd: FormData;
  try { fd = await req.formData(); } catch { return json({ error: "The upload could not be read. Try again." }, 400); }
  const category = fd.get("category");
  if (!isHomepageCategory(category)) return json({ error: "Unknown homepage card." }, 400);
  const file = fd.get("file");
  const fields = Object.fromEntries([...fd.entries()].filter(([k, v]) => k !== "file" && k !== "category" && typeof v === "string"));
  const picked = file instanceof File && file.size > 0 ? { name: file.name, bytes: new Uint8Array(await file.arrayBuffer()) } : null;
  const r = await saveAsset({ category, fields, file: picked, actorId: a.user.id }, liveDeps());
    if (r.ok) { done(); await audit(a.user.id, picked ? "HOMEPAGE_IMAGE_SAVED" : "HOMEPAGE_TEXT_SAVED", "HomepageAsset", category).catch(() => {}); }
    return reply(r);
  } catch (err) {
    console.error("Admin si-homepage upload error:", err);
    return json({ error: "The upload could not be completed. Nothing was changed: try again." }, 500);
  }
}

/** Remove the picture of one card (`?category=ATLAS`). */
export async function DELETE(req: Request) {
  const a = await admin(); if ("error" in a) return a.error;
  const category = new URL(req.url).searchParams.get("category");
  if (!isHomepageCategory(category)) return json({ error: "Unknown homepage card." }, 400);
  const r = await removeImage({ category, actorId: a.user.id }, liveDeps());
  if (r.ok) { done(); await audit(a.user.id, "HOMEPAGE_IMAGE_REMOVED", "HomepageAsset", category).catch(() => {}); }
  return reply(r);
}

/** Current cards for the admin screen (used after a save to refresh the preview). */
export async function GET() {
  const a = await admin(); if ("error" in a) return a.error;
  return json({ assets: await prisma.homepageAsset.findMany() });
}
