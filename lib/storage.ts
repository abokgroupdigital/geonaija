/**
 * Image uploads for the admin media library, stored in Supabase Storage (public bucket) over its REST API.
 * Server-side only: the service key never reaches the browser. The check is by file *content* (magic bytes),
 * never by the browser-supplied type. Pure helpers + an injectable fetch so everything is unit-tested (tests/storage.test.ts).
 */
import { randomUUID } from "node:crypto";

export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // stays under Vercel's 4.5 MB request limit

export interface StorageConfig { url: string; key: string; bucket: string }

/** Needs SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY (the secret key). Bucket defaults to "geonaija-media". */
export function storageConfig(env: NodeJS.ProcessEnv = process.env): StorageConfig | null {
  const url = env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = (env.SUPABASE_SERVICE_ROLE_KEY || env.SUPABASE_SECRET_KEY)?.trim();
  if (!url || !key || !/^https:\/\//i.test(url)) return null;
  return { url, key, bucket: env.SUPABASE_STORAGE_BUCKET?.trim() || "geonaija-media" };
}

export type ImageCheck = { ok: true; ext: "jpg" | "png" | "webp"; contentType: string } | { ok: false; error: string };

export function validateImage(name: string, bytes: Uint8Array): ImageCheck {
  if (bytes.byteLength === 0) return { ok: false, error: "The file is empty." };
  if (bytes.byteLength > MAX_IMAGE_BYTES) return { ok: false, error: `The image is larger than ${MAX_IMAGE_BYTES / 1024 / 1024} MB. Resize it first.` };
  const ext = name.toLowerCase().split(".").pop() ?? "";
  if (!["jpg", "jpeg", "png", "webp"].includes(ext)) return { ok: false, error: "Use a JPG, PNG or WebP image." };
  const b = bytes;
  const isJpg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const isPng = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a;
  const isWebp = b.byteLength > 12 && String.fromCharCode(...b.subarray(0, 4)) === "RIFF" && String.fromCharCode(...b.subarray(8, 12)) === "WEBP";
  // The real content decides the type, so a renamed file is stored (and served) as what it truly is.
  if (isJpg) return { ok: true, ext: "jpg", contentType: "image/jpeg" };
  if (isPng) return { ok: true, ext: "png", contentType: "image/png" };
  if (isWebp) return { ok: true, ext: "webp", contentType: "image/webp" };
  return { ok: false, error: "This file is not a real JPG, PNG or WebP image." };
}

const slug = (s: string) => s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 50) || "image";

/** e.g. "state-images/2026-11/3f2a9c1b-kano-emir-palace.jpg" — never contains user-controlled path parts. */
export function objectPath(category: string, filename: string, ext: string, now = new Date(), id = randomUUID().slice(0, 8)): string {
  const base = slug(filename.replace(/\.[^.]+$/, ""));
  return `${slug(category)}/${now.toISOString().slice(0, 7)}/${id}-${base}.${ext}`;
}

export const publicUrl = (c: StorageConfig, path: string) => `${c.url}/storage/v1/object/public/${c.bucket}/${path}`;

const authHeaders = (c: StorageConfig): Record<string, string> => ({ apikey: c.key, ...(c.key.startsWith("eyJ") ? { Authorization: `Bearer ${c.key}` } : {}) });

type FetchLike = typeof fetch;

const REQUEST_TIMEOUT_MS = 25_000;

async function createBucket(c: StorageConfig, f: FetchLike) {
  const r = await f(`${c.url}/storage/v1/bucket`, { method: "POST", headers: { ...authHeaders(c), "Content-Type": "application/json" }, body: JSON.stringify({ id: c.bucket, name: c.bucket, public: true, file_size_limit: MAX_IMAGE_BYTES, allowed_mime_types: ["image/jpeg", "image/png", "image/webp"] }), signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!r.ok && r.status !== 409) throw new Error(`Could not create the storage bucket "${c.bucket}" (${r.status}). Create it in Supabase → Storage and make it public.`);
}

/** Uploads and returns the public URL. Creates the public bucket on first use if it does not exist. */
export async function uploadImage(c: StorageConfig, path: string, bytes: Uint8Array, contentType: string, f: FetchLike = fetch): Promise<string> {
  const put = () => f(`${c.url}/storage/v1/object/${c.bucket}/${path}`, { method: "POST", headers: { ...authHeaders(c), "Content-Type": contentType, "x-upsert": "false" }, body: bytes as BodyInit, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  let r = await put();
  if (r.status === 404 || r.status === 400) {
    const text = await r.clone().text().catch(() => "");
    if (/bucket not found/i.test(text)) { await createBucket(c, f); r = await put(); }
  }
  if (!r.ok) {
    const detail = await r.text().catch(() => "");
    console.error("Supabase Storage upload failed:", r.status, detail.slice(0, 300));
    throw new Error(`Upload failed (${r.status}). Check SUPABASE_URL and the service key.`);
  }
  return publicUrl(c, path);
}

/** Best-effort delete, only for files that live in our own bucket. Returns whether a delete was attempted. */
export async function deleteStoredImage(c: StorageConfig, url: string, f: FetchLike = fetch): Promise<boolean> {
  const prefix = `${c.url}/storage/v1/object/public/${c.bucket}/`;
  if (!url.startsWith(prefix)) return false;
  const path = url.slice(prefix.length);
  if (!path || path.includes("..")) return false;
  await f(`${c.url}/storage/v1/object/${c.bucket}/${path}`, { method: "DELETE", headers: authHeaders(c) }).catch(() => {});
  return true;
}
