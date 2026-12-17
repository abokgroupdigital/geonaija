import { NextResponse } from "next/server";
import { apiUser } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { MAX_IMAGE_BYTES, objectPath, storageConfig, uploadImage, validateImage } from "@/lib/storage";

export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";

const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  try {
    const user = await apiUser();
    if (!user) return json({ error: "Sign in as an administrator." }, 401);
    if (user.role !== "ADMIN") return json({ error: "Only administrators can upload images." }, 403);

    const declared = Number(request.headers.get("content-length") ?? 0);
    if (declared > MAX_IMAGE_BYTES + 200_000) return json({ error: `The image is larger than ${MAX_IMAGE_BYTES / 1024 / 1024} MB. Resize it first.` }, 413);

    let form: FormData;
    try { form = await request.formData(); } catch { return json({ error: "The upload could not be read. Try again." }, 400); }

    const file = form.get("file");
    const category = String(form.get("category") || "other").slice(0, 60);
    const altText = String(form.get("altText") || "").slice(0, 250);
    if (!(file instanceof File)) return json({ error: "Choose an image." }, 400);

    const bytes = new Uint8Array(await file.arrayBuffer());
    const check = validateImage(file.name, bytes);
    if (!check.ok) return json({ error: check.error }, 400);

    const config = storageConfig();
    if (!config) return json({ error: "Image storage is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server." }, 503);

    let url: string;
    try {
      url = await uploadImage(config, objectPath(category, file.name, check.ext), bytes, check.contentType);
    } catch (e) {
      console.error("Admin image upload to storage failed:", e);
      return json({ error: e instanceof Error ? e.message : "Storage upload failed." }, 502);
    }

    const media = await prisma.mediaItem.create({
      data: { filename: file.name.slice(0, 255), url, category, description: altText || null, fileSize: file.size },
    });
    return json({ success: true, url, mediaId: media.id });
  } catch (error) {
    console.error("Admin image upload failed:", error);
    return json({ error: "The upload failed on the server. Try again." }, 500);
  }
}
