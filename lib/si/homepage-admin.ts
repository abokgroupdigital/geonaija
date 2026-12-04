/**
 * Server-side save / replace / remove of a homepage card image. Written with injected dependencies so the order of
 * operations (the safety property the brief asks for) is tested without a database or a real storage service:
 *   upload the new file → update the database row → ONLY THEN delete the previous file.
 * If the upload or the database update fails, the previous image stays in place, untouched.
 */
import { MAX_IMAGE_BYTES, objectPath, validateImage, type StorageConfig } from "@/lib/storage";
import { DEFAULTS, HomepageAssetSchema, assetPhotoError, type HomepageCategory } from "./homepage-assets";

export interface StoredRow { id: string; imageUrl: string | null; storagePath: string | null }
export interface Deps {
  storage: StorageConfig | null;
  upload: (c: StorageConfig, path: string, bytes: Uint8Array, contentType: string) => Promise<string>;
  remove: (c: StorageConfig, url: string) => Promise<unknown>;
  find: (category: HomepageCategory) => Promise<StoredRow | null>;
  save: (category: HomepageCategory, data: Record<string, unknown>, existing: StoredRow | null) => Promise<void>;
}
export type Result = { ok: true; message: string; imageUrl: string | null } | { ok: false; status: number; error: string };

const fail = (status: number, error: string): Result => ({ ok: false, status, error });
const prefixOf = (c: StorageConfig) => `${c.url}/storage/v1/object/public/${c.bucket}/`;

export async function saveAsset(input: { category: HomepageCategory; fields: Record<string, unknown>; file: { name: string; bytes: Uint8Array } | null; actorId: string }, d: Deps): Promise<Result> {
  const parsed = HomepageAssetSchema.safeParse(input.fields);
  if (!parsed.success) return fail(400, parsed.error.issues[0]?.message ?? "Check the form and try again.");
  const f = parsed.data;
  const existing = await d.find(input.category);

  let imageUrl = existing?.imageUrl ?? null;
  let storagePath = existing?.storagePath ?? null;
  let uploadedNew = false;

  if (input.file) {
    const check = validateImage(input.file.name, input.file.bytes);
    if (!check.ok) return fail(400, check.error);
    if (!d.storage) return fail(503, "Image storage is not configured. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the environment (see .env.example).");
    const photoErr = assetPhotoError(true, f);
    if (photoErr) return fail(400, photoErr);
    const path = objectPath("homepage", `${input.category}-${input.file.name}`, check.ext);
    try { imageUrl = await d.upload(d.storage, path, input.file.bytes, check.contentType); storagePath = path; uploadedNew = true; }
    catch (e) { return fail(502, e instanceof Error ? e.message : "The upload failed. Nothing was changed."); }
  } else {
    const photoErr = assetPhotoError(!!imageUrl, f);
    if (photoErr) return fail(400, photoErr);
  }

  const data = { title: f.title, description: f.description, altText: f.altText ?? null, imageCredit: f.imageCredit ?? null, imageLicense: f.imageLicense ?? null, sourceUrl: f.sourceUrl ?? null, isActive: f.isActive, imageUrl, storagePath, updatedBy: input.actorId };
  try { await d.save(input.category, data, existing); }
  catch {
    // The new file is now orphaned: remove it, and leave the old image exactly as it was.
    if (uploadedNew && d.storage && imageUrl) await d.remove(d.storage, imageUrl).catch(() => {});
    return fail(500, "The picture was uploaded but the page could not be updated, so the previous image was kept. Please try again.");
  }

  // Only now is the previous file safe to remove (best effort: a leftover file is harmless, a missing one is not).
  if (uploadedNew && existing?.imageUrl && existing.imageUrl !== imageUrl && d.storage && existing.imageUrl.startsWith(prefixOf(d.storage))) await d.remove(d.storage, existing.imageUrl).catch(() => {});
  return { ok: true, message: uploadedNew ? (existing?.imageUrl ? "Image replaced." : "Image uploaded.") : "Saved.", imageUrl };
}

/** Removes the picture only (title, description and credit text are kept); the card falls back to its default look. */
export async function removeImage(input: { category: HomepageCategory; actorId: string }, d: Deps): Promise<Result> {
  const existing = await d.find(input.category);
  if (!existing?.imageUrl) return { ok: true, message: "There was no image to remove.", imageUrl: null };
  try { await d.save(input.category, { imageUrl: null, storagePath: null, altText: null, imageCredit: null, imageLicense: null, sourceUrl: null, updatedBy: input.actorId }, existing); }
  catch { return fail(500, "The image could not be removed. Please try again."); }
  if (d.storage && existing.imageUrl.startsWith(prefixOf(d.storage))) await d.remove(d.storage, existing.imageUrl).catch(() => {});
  return { ok: true, message: "Image removed.", imageUrl: null };
}

export const SIZE_LIMIT_MB = MAX_IMAGE_BYTES / 1024 / 1024;
export const defaultText = (c: HomepageCategory) => ({ title: DEFAULTS[c].title, description: DEFAULTS[c].description });
