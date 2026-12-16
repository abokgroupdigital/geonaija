import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireAdmin } from "@/lib/auth";
import prisma from "@/lib/prisma";

export const runtime = "nodejs";
export const maxDuration = 60;

const TYPES: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif",
};

export async function POST(request: Request) {
  try {
    await requireAdmin();
    const form = await request.formData();
    const file = form.get("file");
    const category = String(form.get("category") || "other").slice(0, 60);
    const altText = String(form.get("altText") || "").slice(0, 250);
    if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image." }, { status: 400 });
    const ext = TYPES[file.type];
    if (!ext) return NextResponse.json({ error: "Use JPG, PNG, WebP or AVIF." }, { status: 400 });
    if (file.size < 1 || file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Images must be under 8 MB." }, { status: 400 });

    const supabaseUrl = process.env.SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const bucket = process.env.SUPABASE_STORAGE_BUCKET || "geonaija-media";
    if (!supabaseUrl || !serviceKey) return NextResponse.json({ error: "Configure SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY on the server." }, { status: 503 });

    const bytes = Buffer.from(await file.arrayBuffer());
    const key = `${category.toLowerCase().replace(/[^a-z0-9-]/g, "-")}/${Date.now()}-${randomUUID()}.${ext}`;
    const baseUrl = supabaseUrl.trim().replace(/\/+$/, ""); // drop any trailing slash(es) so the paths below join cleanly
    const endpoint = `${baseUrl}/storage/v1/object/${bucket}/${key}`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, "Content-Type": file.type, "x-upsert": "false" },
      body: bytes,
      signal: AbortSignal.timeout(25_000),
    });
    if (!response.ok) {
      const detail = await response.text();
      console.error("Supabase Storage upload failed:", response.status, detail);
      return NextResponse.json({ error: "Storage upload failed. Check that the bucket exists and server credentials are valid." }, { status: 502 });
    }
    const url = `${baseUrl}/storage/v1/object/public/${bucket}/${key}`;
    const media = await prisma.mediaItem.create({
      data: { filename: file.name.slice(0, 255), url, category, description: altText || null, fileSize: file.size }, // MediaItem keeps alt text in `description` (same as resolvePhoto in app/admin/actions.ts)
    });
    return NextResponse.json({ success: true, url, mediaId: media.id });
  } catch (error) {
    console.error("Admin image upload failed:", error);
    return NextResponse.json({ error: "Upload failed or access denied." }, { status: 500 });
  }
}
