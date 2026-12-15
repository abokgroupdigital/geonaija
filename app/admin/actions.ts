"use server";

import { revalidatePath, updateTag } from "next/cache";
import { invalidatePublicContent } from "@/lib/revalidate";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { cancelCycle, pauseCycle, runUpdateCycle } from "@/lib/updater/engine";
import { audit, humanDecision, rollbackVersion } from "@/lib/updater/store";
import { roleChangeError, ROLES } from "@/lib/access";
import { deleteStoredImage, objectPath, storageConfig, uploadImage, validateImage } from "@/lib/storage";
import { BrandingSchema, GovernmentHousePhotoSchema, GovernorPhotoSchema, InstitutionSchema, MediaSchema, NewsSchema, MEDIA_CATEGORIES, PlaceCreateSchema, PlaceSchema, ResourceImageSchema, StateContentSchema, StatePhotoSchema, packSocialLinks, photoMetaError, slugify, uniqueSlug } from "@/lib/content";

// Every action re-checks the admin role itself — never rely on the page having been guarded.
export async function startCycleAction(formData: FormData) {
  const admin = await requireAdmin();
  const dryRun = formData.get("dryRun") === "on";
  await runUpdateCycle({ trigger: "MANUAL", dryRun, actorId: admin.id, timeBudgetMs: 50_000, force: dryRun });
  revalidatePath("/admin/updates");
  if (!dryRun) invalidatePublicContent(); // auto-approved changes are public
}

export async function cycleControlAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  const op = z.enum(["pause", "cancel", "resume"]).parse(formData.get("op"));
  if (op === "pause") await pauseCycle(id, admin.id);
  else if (op === "cancel") await cancelCycle(id, admin.id);
  else await runUpdateCycle({ trigger: "MANUAL", resumeCycleId: id, actorId: admin.id, timeBudgetMs: 50_000 });
  revalidatePath("/admin/updates");
  revalidatePath(`/admin/updates/${id}`);
  invalidatePublicContent(); // approved / applied / rolled-back data is public
}

export async function reviewAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  const decision = z.enum(["APPROVE", "REJECT"]).parse(formData.get("decision"));
  const note = z.string().max(1000).optional().parse(formData.get("note") || undefined);
  await humanDecision(id, admin.id, decision, note);
  revalidatePath("/admin/reviews");
  revalidatePath("/admin/versions");
  invalidatePublicContent(); // approved / applied / rolled-back data is public
}

export async function rollbackAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  await rollbackVersion(id, admin.id, "Rolled back from admin dashboard");
  revalidatePath("/admin/versions");
  invalidatePublicContent();
}

const SourceSchema = z.object({
  name: z.string().trim().min(2).max(120),
  url: z.string().url().refine((u) => u.startsWith("https://"), "Sources must use https"),
  sourceType: z.enum(["API", "JSON", "RSS", "HTML", "DOCUMENT", "DATASET"]),
  authority: z.enum(["OFFICIAL_GOVERNMENT", "OFFICIAL_INSTITUTION", "INTERNATIONAL_DATASET", "APPROVED_OTHER"]),
  reliability: z.coerce.number().min(0).max(1),
  allowedCategories: z.string().transform((s) => s.split(",").map((x) => x.trim()).filter(Boolean)),
  notes: z.string().max(1000).optional(),
});

export async function addSourceAction(formData: FormData) {
  const admin = await requireAdmin();
  const data = SourceSchema.parse(Object.fromEntries(formData));
  const created = await prisma.dataSource.create({ data: { ...data, active: false } }); // new sources start inactive until explicitly approved
  await audit(admin.id, "SOURCE_ADDED", "DataSource", created.id, { url: data.url });
  revalidatePath("/admin/sources");
}

export async function toggleSourceAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  const s = await prisma.dataSource.findUnique({ where: { id } });
  if (!s) return;
  await prisma.dataSource.update({ where: { id }, data: { active: !s.active } });
  await audit(admin.id, s.active ? "SOURCE_DEACTIVATED" : "SOURCE_ACTIVATED", "DataSource", id);
  revalidatePath("/admin/sources");
}

export async function reviewImageAction(formData: FormData) {
  const admin = await requireAdmin();
  const kind = z.enum(["state", "place", "governor", "governmentHouse"]).parse(formData.get("kind"));
  const id = z.string().min(1).parse(formData.get("id"));
  const status = z.enum(["APPROVED", "REJECTED"]).parse(formData.get("status"));
  if (kind === "governor") await prisma.state.update({ where: { id }, data: { governorPhotoStatus: status } });
  else if (kind === "governmentHouse") await prisma.state.update({ where: { id }, data: { governmentHousePhotoStatus: status } });
  else if (kind === "state") await prisma.state.update({ where: { id }, data: { imageStatus: status } });
  else await prisma.place.update({ where: { id }, data: { imageStatus: status } });
  await audit(admin.id, `IMAGE_${status}`, kind === "place" ? "Place" : "State", id);
  revalidatePath("/admin/images");
  invalidatePublicContent(); // approved / applied / rolled-back data is public
}

// ─────────────── Content tools: state photos & governor, places, news, media library, branding ───────────────
// Form actions return nothing: validation problems are thrown (shown by app/error.tsx) so bad data never reaches the database.
const fail = (msg: string): never => { throw new Error(msg); };
const form = (fd: FormData) => Object.fromEntries(fd);


/**
 * Photo fields accept EITHER an uploaded file (stored in the existing Supabase Storage bucket and registered in the
 * media library) OR an address typed into the URL box. An uploaded file wins. Returns the address to save.
 * Uploading again for the same record simply replaces its photo; the earlier file stays in the media library
 * until someone removes it there, so a mistaken replacement can always be undone.
 */
async function resolvePhoto(fd: FormData, fileField: string, typedUrl: string | undefined, meta: { category: (typeof MEDIA_CATEGORIES)[number]; label: string; credit?: string; license?: string; alt?: string }): Promise<string | undefined> {
  const file = fd.get(fileField);
  if (!(file instanceof File) || file.size === 0) return typedUrl;
  const cfg = storageConfig();
  if (!cfg) return fail("Image upload is not set up yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the environment (see .env.example), or paste a photo address instead.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateImage(file.name, bytes);
  if (!check.ok) return fail(check.error);
  const url = await uploadImage(cfg, objectPath(meta.category, `${meta.label}-${file.name}`, check.ext), bytes, check.contentType);
  await prisma.mediaItem.create({ data: { filename: file.name.slice(0, 200), url, category: meta.category, fileSize: bytes.byteLength, photographer: meta.credit ?? null, license: meta.license ?? null, description: (meta.alt ?? meta.label).slice(0, 1000) } });
  return url;
}

/** State banner + governor in one form. A photo saved by an admin is APPROVED at once (the admin is the human check);
 *  the governor photo is tied to the governor's name, so changing the name hides the old photo automatically. */
export async function saveStateContentAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = StateContentSchema.parse(form(formData));
  const stateRow = await prisma.state.findUnique({ where: { id: d.stateId }, select: { name: true } });
  if (!stateRow) fail("Unknown state.");
  const imageUrl = await resolvePhoto(formData, "imageFile", d.imageUrl, { category: "State Images", label: `${stateRow!.name}-hero`, credit: d.imageCredit, license: d.imageLicense, alt: d.imageAlt });
  const governorPhotoUrl = await resolvePhoto(formData, "governorPhotoFile", d.governorPhotoUrl, { category: "Governors", label: `${stateRow!.name}-governor`, credit: d.governorPhotoCredit, license: d.governorPhotoLicense, alt: d.governorName ? `Portrait of ${d.governorName}` : undefined });
  const bannerErr = photoMetaError(imageUrl, d.imageCredit, d.imageLicense);
  const govErr = photoMetaError(governorPhotoUrl, d.governorPhotoCredit, d.governorPhotoLicense);
  if (bannerErr || govErr) fail(bannerErr ?? govErr!);
  if (governorPhotoUrl && !d.governorName) fail("Enter the governor's name before adding a governor photo.");
  const data = {
    imageUrl: imageUrl ?? null, imageCredit: d.imageCredit ?? null, imageLicense: d.imageLicense ?? null, imageSourceUrl: d.imageSourceUrl ?? null, imageAlt: d.imageAlt ?? null,
    imageStatus: imageUrl ? ("APPROVED" as const) : ("NONE" as const),
    governorName: d.governorName ?? null, governorTitle: d.governorTitle ?? null, deputyGovernorName: d.deputyGovernorName ?? null, governorParty: d.governorParty ?? null, governorAssumedOffice: d.governorAssumedOffice ?? null, governorProfile: d.governorProfile ?? null,
    governorPhotoUrl: governorPhotoUrl ?? null, governorPhotoCredit: d.governorPhotoCredit ?? null, governorPhotoLicense: d.governorPhotoLicense ?? null, governorPhotoSourceUrl: d.governorPhotoSourceUrl ?? null,
    governorPhotoStatus: governorPhotoUrl ? ("APPROVED" as const) : ("NONE" as const),
    governorPhotoFor: governorPhotoUrl ? d.governorName ?? null : null,
    slogan: d.slogan ?? null, officialWebsite: d.officialWebsite ?? null, lgaCount: d.lgaCount ?? null, senatorialDistricts: d.senatorialDistricts ?? null,
    contactAddress: d.contactAddress ?? null, contactPhone: d.contactPhone ?? null, contactEmail: d.contactEmail ?? null,
    industries: d.industries, majorRoads: d.majorRoads, airports: d.airports, railways: d.railways, waterways: d.waterways, governmentOffices: d.governmentOffices,
  };
  await prisma.state.update({ where: { id: d.stateId }, data });
  await audit(admin.id, "STATE_CONTENT_SAVED", "State", d.stateId, { banner: !!imageUrl, governor: d.governorName ?? null, governorPhoto: !!governorPhotoUrl });
  invalidatePublicContent(); revalidatePath("/admin/states");
}

/**
 * Photo-only forms on /admin/content. The image itself is already uploaded (ImageUpload → /api/admin/upload, admin-only,
 * registered in the media library) or typed as an address; these actions only record which photo a state / governor uses.
 * Unlike saveStateContentAction they change nothing else on the state. A photo saved by an admin is APPROVED at once.
 * Re-saving the photo that is already stored keeps its stored credit / licence / source when the form leaves them blank.
 */
const sameText = (a?: string | null, b?: string | null) => (a ?? "").trim().toLowerCase() === (b ?? "").trim().toLowerCase();

export async function saveStatePhotoAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = StatePhotoSchema.parse(form(formData));
  const row = await prisma.state.findUnique({ where: { id: d.stateId }, select: { imageUrl: true, imageCredit: true, imageLicense: true, imageSourceUrl: true } });
  if (!row) return fail("Unknown state.");
  const unchanged = !!d.imageUrl && d.imageUrl === row.imageUrl;
  const credit = d.imageCredit ?? (unchanged ? row.imageCredit ?? undefined : undefined);
  const license = d.imageLicense ?? (unchanged ? row.imageLicense ?? undefined : undefined);
  const err = photoMetaError(d.imageUrl, credit, license);
  if (err) return fail(err);
  await prisma.state.update({
    where: { id: d.stateId },
    data: {
      imageUrl: d.imageUrl ?? null,
      imageCredit: d.imageUrl ? credit ?? null : null,
      imageLicense: d.imageUrl ? license ?? null : null,
      imageSourceUrl: d.imageUrl ? d.imageSourceUrl ?? (unchanged ? row.imageSourceUrl : null) : null,
      imageStatus: d.imageUrl ? "APPROVED" : "NONE",
      ...(unchanged ? {} : { imageAlt: null }), // alt text described the previous picture
    },
  });
  await audit(admin.id, "STATE_PHOTO_SAVED", "State", d.stateId, { photo: !!d.imageUrl });
  invalidatePublicContent(); revalidatePath("/admin/content"); revalidatePath("/admin/states");
}

export async function saveGovernorPhotoAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = GovernorPhotoSchema.parse(form(formData));
  const row = await prisma.state.findUnique({ where: { id: d.stateId }, select: { governorName: true, governorPhotoUrl: true, governorPhotoCredit: true, governorPhotoLicense: true, governorPhotoSourceUrl: true } });
  if (!row) return fail("Unknown state.");
  const unchanged = !!d.photoUrl && d.photoUrl === row.governorPhotoUrl;
  // A stored portrait belongs to the governor it was approved for. Never re-label someone else's portrait as the new governor's.
  if (unchanged && row.governorName && !sameText(row.governorName, d.governorName)) {
    return fail("The governor's name has changed. Upload a portrait of the new governor (or remove the old photo) before saving.");
  }
  const credit = d.credit ?? (unchanged ? row.governorPhotoCredit ?? undefined : undefined);
  const license = d.license ?? (unchanged ? row.governorPhotoLicense ?? undefined : undefined);
  const err = photoMetaError(d.photoUrl, credit, license);
  if (err) return fail(err);
  await prisma.state.update({
    where: { id: d.stateId },
    data: {
      governorName: d.governorName,
      governorPhotoUrl: d.photoUrl ?? null,
      governorPhotoCredit: d.photoUrl ? credit ?? null : null,
      governorPhotoLicense: d.photoUrl ? license ?? null : null,
      governorPhotoSourceUrl: d.photoUrl ? d.sourceUrl ?? (unchanged ? row.governorPhotoSourceUrl : null) : null,
      governorPhotoStatus: d.photoUrl ? "APPROVED" : "NONE",
      governorPhotoFor: d.photoUrl ? d.governorName : null,
    },
  });
  await audit(admin.id, "GOVERNOR_PHOTO_SAVED", "State", d.stateId, { governor: d.governorName, photo: !!d.photoUrl });
  invalidatePublicContent(); revalidatePath("/admin/content"); revalidatePath("/admin/states");
}

/** The Government House photo under a state's contact address (the FCT Administration headquarters for the FCT). Same rules as the governor photo. */
export async function saveGovernmentHousePhotoAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = GovernmentHousePhotoSchema.parse(form(formData));
  const row = await prisma.state.findUnique({ where: { id: d.stateId }, select: { governmentHousePhotoUrl: true, governmentHousePhotoCredit: true, governmentHousePhotoLicense: true, governmentHousePhotoSourceUrl: true } });
  if (!row) return fail("Unknown state.");
  const unchanged = !!d.photoUrl && d.photoUrl === row.governmentHousePhotoUrl;
  const credit = d.credit ?? (unchanged ? row.governmentHousePhotoCredit ?? undefined : undefined);
  const license = d.license ?? (unchanged ? row.governmentHousePhotoLicense ?? undefined : undefined);
  const err = photoMetaError(d.photoUrl, credit, license);
  if (err) return fail(err);
  await prisma.state.update({
    where: { id: d.stateId },
    data: {
      governmentHousePhotoUrl: d.photoUrl ?? null,
      governmentHousePhotoCredit: d.photoUrl ? credit ?? null : null,
      governmentHousePhotoLicense: d.photoUrl ? license ?? null : null,
      governmentHousePhotoSourceUrl: d.photoUrl ? d.sourceUrl ?? (unchanged ? row.governmentHousePhotoSourceUrl : null) : null,
      governmentHousePhotoStatus: d.photoUrl ? "APPROVED" : "NONE",
    },
  });
  await audit(admin.id, "GOVERNMENT_HOUSE_PHOTO_SAVED", "State", d.stateId, { photo: !!d.photoUrl });
  invalidatePublicContent(); revalidatePath("/admin/content");
}

export async function savePlaceAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = PlaceSchema.parse(form(formData));
  const row = await prisma.place.findUnique({ where: { id: d.id }, select: { name: true, kind: true } });
  if (!row) return fail("This place no longer exists.");
  const imageUrl = await resolvePhoto(formData, "imageFile", d.imageUrl, { category: row.kind === "UNIVERSITY" ? "Universities" : "Tourist Attractions", label: row.name, credit: d.imageCredit, license: d.imageLicense, alt: d.imageAlt });
  const err = photoMetaError(imageUrl, d.imageCredit, d.imageLicense);
  if (err) fail(err);
  const { id, ...rest } = d;
  await prisma.place.update({
    where: { id },
    data: {
      description: rest.description ?? null, location: rest.location ?? null, gpsCoords: rest.gpsCoords ?? null, operatingHours: rest.operatingHours ?? null, admissionFee: rest.admissionFee ?? null,
      institutionType: rest.institutionType ?? null, ownership: rest.ownership ?? null, website: rest.website ?? null, established: rest.established ?? null, isPublished: rest.isPublished,
      imageUrl: imageUrl ?? null, imageCredit: rest.imageCredit ?? null, imageLicense: rest.imageLicense ?? null, imageSourceUrl: rest.imageSourceUrl ?? null, imageAlt: rest.imageAlt ?? null,
      imageStatus: imageUrl ? "APPROVED" : "NONE",
    },
  });
  await audit(admin.id, "PLACE_SAVED", "Place", id);
  invalidatePublicContent(); revalidatePath("/admin/places");
}

/** Adds a tourist attraction, festival or landmark industry to a state (photo and details are added next, in the same screen). */
export async function createPlaceAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = PlaceCreateSchema.parse(form(formData));
  const exists = await prisma.place.findUnique({ where: { stateId_kind_name: { stateId: d.stateId, kind: d.kind, name: d.name } } });
  if (exists) fail(`“${d.name}” is already listed for that state: find it in the list and edit it.`);
  const created = await prisma.place.create({ data: { stateId: d.stateId, kind: d.kind, name: d.name, location: d.location ?? null, description: d.description ?? null, isPublished: true } });
  await audit(admin.id, "PLACE_CREATED", "Place", created.id, { name: d.name, kind: d.kind });
  invalidatePublicContent(); revalidatePath("/admin/places");
}

/** Natural-resource card: description, location and photograph (upload or address) with credit, licence and alt text. */
export async function saveResourceAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = ResourceImageSchema.parse(form(formData));
  const row = await prisma.resource.findUnique({ where: { id: d.id }, select: { name: true } });
  if (!row) return fail("This resource no longer exists.");
  const imageUrl = await resolvePhoto(formData, "imageFile", d.imageUrl, { category: "Other", label: `resource-${row.name}`, credit: d.imageCredit, license: d.imageLicense, alt: d.imageAlt });
  const err = photoMetaError(imageUrl, d.imageCredit, d.imageLicense);
  if (err) fail(err);
  await prisma.resource.update({ where: { id: d.id }, data: { description: d.description ?? null, locationWithinState: d.locationWithinState ?? null, imageUrl: imageUrl ?? null, imageCredit: d.imageCredit ?? null, imageLicense: d.imageLicense ?? null, imageSourceUrl: d.imageSourceUrl ?? null, imageAlt: d.imageAlt ?? null } });
  await audit(admin.id, "RESOURCE_SAVED", "Resource", String(d.id));
  invalidatePublicContent("resources"); revalidatePath("/admin/resources");
}

export async function saveNewsAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = NewsSchema.parse(form(formData));
  const { id, publish, slug: wantedSlug, ...fields } = d;
  const existing = id ? await prisma.newsArticle.findUnique({ where: { id } }) : null;
  const base = slugify(wantedSlug || fields.title);
  const finalSlug = existing && existing.slug === base ? base : await freeSlug(base, existing?.id);
  const data = {
    ...fields, slug: finalSlug,
    summary: fields.summary ?? null, stateId: fields.stateId ?? null, imageUrl: fields.imageUrl ?? null, imageCredit: fields.imageCredit ?? null, source: fields.source ?? null, sourceUrl: fields.sourceUrl ?? null,
    isPublished: publish,
    publishedAt: publish ? existing?.publishedAt ?? new Date() : null,
  };
  const saved = existing ? await prisma.newsArticle.update({ where: { id: existing.id }, data }) : await prisma.newsArticle.create({ data });
  await audit(admin.id, existing ? "NEWS_UPDATED" : "NEWS_CREATED", "NewsArticle", saved.id, { slug: saved.slug, published: saved.isPublished });
  updateTag("news"); revalidatePath("/news"); revalidatePath(`/news/${saved.slug}`); revalidatePath("/admin/news");
}

async function freeSlug(base: string, ownId?: string): Promise<string> {
  const rows = await prisma.newsArticle.findMany({ where: { slug: { startsWith: base } }, select: { id: true, slug: true } });
  const taken = new Set(rows.filter((r) => r.id !== ownId).map((r) => r.slug));
  return uniqueSlug(base, (s) => taken.has(s));
}

export async function newsToggleAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  const op = z.enum(["publish", "unpublish", "pin", "breaking", "delete"]).parse(formData.get("op"));
  const a = await prisma.newsArticle.findUnique({ where: { id } });
  if (!a) return;
  if (op === "delete") await prisma.newsArticle.delete({ where: { id } });
  else if (op === "publish") await prisma.newsArticle.update({ where: { id }, data: { isPublished: true, publishedAt: a.publishedAt ?? new Date() } });
  else if (op === "unpublish") await prisma.newsArticle.update({ where: { id }, data: { isPublished: false } });
  else if (op === "pin") await prisma.newsArticle.update({ where: { id }, data: { isPinned: !a.isPinned } });
  else await prisma.newsArticle.update({ where: { id }, data: { isBreaking: !a.isBreaking } });
  await audit(admin.id, `NEWS_${op.toUpperCase()}`, "NewsArticle", id);
  updateTag("news"); revalidatePath("/news"); revalidatePath(`/news/${a.slug}`); revalidatePath("/admin/news");
}

export async function addMediaAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = MediaSchema.parse(form(formData));
  const created = await prisma.mediaItem.create({ data: { ...d, dimensions: d.dimensions ?? null, fileSize: d.fileSize ?? null, photographer: d.photographer ?? null, license: d.license ?? null, description: d.description ?? null } });
  await audit(admin.id, "MEDIA_ADDED", "MediaItem", created.id, { url: d.url });
  revalidatePath("/admin/media");
}

/** Upload an image file into the media library (stored in Supabase Storage). */
export async function uploadMediaAction(formData: FormData) {
  const admin = await requireAdmin();
  const cfg = storageConfig();
  if (!cfg) fail("Image upload is not set up yet. Add SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to the environment (see .env.example).");
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return fail("Choose an image file first.");
  const meta = MediaSchema.omit({ filename: true, url: true, fileSize: true }).parse(form(formData));
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateImage(file.name, bytes);
  if (!check.ok) return fail(check.error);
  const path = objectPath(meta.category, file.name, check.ext);
  const url = await uploadImage(cfg!, path, bytes, check.contentType);
  const created = await prisma.mediaItem.create({ data: { filename: file.name.slice(0, 200), url, category: meta.category, fileSize: bytes.byteLength, dimensions: meta.dimensions ?? null, photographer: meta.photographer ?? null, license: meta.license ?? null, description: meta.description ?? null } });
  await audit(admin.id, "MEDIA_UPLOADED", "MediaItem", created.id, { bytes: bytes.byteLength, type: check.contentType });
  revalidatePath("/admin/media");
}

export async function deleteMediaAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  const item = await prisma.mediaItem.findUnique({ where: { id } });
  // Uploaded files are removed from storage too (only files in our own bucket; links elsewhere are left alone).
  const cfg = storageConfig();
  if (item && cfg) await deleteStoredImage(cfg, item.url);
  await prisma.mediaItem.delete({ where: { id } }).catch(() => {});
  await audit(admin.id, "MEDIA_DELETED", "MediaItem", id);
  revalidatePath("/admin/media");
}

export async function saveBrandingAction(formData: FormData) {
  const admin = await requireAdmin();
  const { x, facebook, instagram, youtube, linkedin, whatsapp, ...d } = BrandingSchema.parse(form(formData));
  const data = { ...d, logoLightUrl: d.logoLightUrl ?? null, logoDarkUrl: d.logoDarkUrl ?? null, faviconUrl: d.faviconUrl ?? null, contactEmail: d.contactEmail ?? null, phoneNumber: d.phoneNumber ?? null, socialLinks: packSocialLinks({ x, facebook, instagram, youtube, linkedin, whatsapp }) };
  await prisma.brandingConfig.upsert({ where: { id: "main" }, update: data, create: { id: "main", ...data } });
  await audit(admin.id, "BRANDING_SAVED", "BrandingConfig", "main");
  invalidatePublicContent("branding"); revalidatePath("/admin/branding");
}

// ─────────────── Universities & schools, verification fixes, user access ───────────────
export async function createInstitutionAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = InstitutionSchema.parse(form(formData));
  const exists = await prisma.place.findUnique({ where: { stateId_kind_name: { stateId: d.stateId, kind: "UNIVERSITY", name: d.name } } });
  if (exists) fail(`“${d.name}” is already listed for that state — find it in the list and edit it.`);
  const created = await prisma.place.create({ data: { stateId: d.stateId, kind: "UNIVERSITY", name: d.name, institutionType: d.institutionType, ownership: d.ownership ?? null, location: d.location ?? null, website: d.website ?? null, established: d.established ?? null, description: d.description ?? null, isPublished: true } });
  await audit(admin.id, "INSTITUTION_CREATED", "Place", created.id, { name: d.name, type: d.institutionType });
  invalidatePublicContent(); revalidatePath("/admin/universities"); revalidatePath("/admin/schools");
}

/** Removes a stale governor portrait (the person is no longer governor) so a new one can be added. */
export async function clearGovernorPhotoAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  await prisma.state.update({ where: { id }, data: { governorPhotoUrl: null, governorPhotoCredit: null, governorPhotoLicense: null, governorPhotoSourceUrl: null, governorPhotoStatus: "NONE", governorPhotoFor: null } });
  await audit(admin.id, "GOVERNOR_PHOTO_CLEARED", "State", id);
  invalidatePublicContent(); revalidatePath("/admin/verification");
}

export async function setUserRoleAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.string().min(1).parse(formData.get("id"));
  const newRole = z.enum(ROLES).parse(formData.get("role"));
  const target = await prisma.profile.findUnique({ where: { id } });
  if (!target) return;
  const adminCount = await prisma.profile.count({ where: { role: "ADMIN" } });
  const err = roleChangeError({ actorId: admin.id, targetId: id, targetRole: target.role, newRole, adminCount });
  if (err) fail(err);
  await prisma.profile.update({ where: { id }, data: { role: newRole } });
  await audit(admin.id, "USER_ROLE_CHANGED", "Profile", id, { email: target.email, from: target.role, to: newRole });
  revalidatePath("/admin/users");
}
