"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import prisma from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { audit } from "@/lib/updater/store";
import { invalidatePublicContent } from "@/lib/revalidate";
import { FaqSchema, LgaCreateSchema, LgaRowSchema, ReferenceSchema, StateGeographySchema } from "@/lib/content";

/**
 * Admin → State data. Every action re-checks the admin role itself (the page being guarded is not relied on),
 * validates with the shared schemas, writes an audit entry and refreshes the public cache.
 */
const form = (fd: FormData) => Object.fromEntries(fd);
const done = (stateId: string) => { invalidatePublicContent(); revalidatePath("/admin/state-data"); void stateId; };
const fail = (m: string): never => { throw new Error(m); };

export async function saveStateGeographyAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = StateGeographySchema.parse(form(formData));
  const state = await prisma.state.findUnique({ where: { id: d.stateId }, select: { id: true, name: true, population: true, populationVerifiedAt: true, landAreaVerifiedAt: true } });
  if (!state) return fail("Unknown state.");

  // Neighbours must be real profiles, so every link on the public page works.
  const known = new Set((await prisma.state.findMany({ select: { name: true } })).map((s: { name: string }) => s.name));
  const bad = d.neighbouringStates.filter((n: string) => !known.has(n));
  if (bad.length) return fail(`Not a state profile: ${bad.join(", ")}. Use the exact names (for example "Federal Capital Territory").`);
  if (d.neighbouringStates.includes(state.name)) return fail("A state cannot border itself.");

  const stamp = (c: "keep" | "now" | "clear", current: Date | null) => (c === "now" ? new Date() : c === "clear" ? null : current);
  await prisma.state.update({
    where: { id: state.id },
    data: {
      population: d.population, populationYear: d.populationYear ?? null, populationBasis: d.populationBasis ?? null,
      populationSource: d.populationSource ?? null, populationSourceUrl: d.populationSourceUrl ?? null,
      // Changing the number without re-checking it clears the "checked" date: an old check never vouches for a new figure.
      populationVerifiedAt: d.population !== state.population && d.populationCheck === "keep" ? null : stamp(d.populationCheck, state.populationVerifiedAt),
      landAreaKm2: d.landAreaKm2, landAreaSource: d.landAreaSource ?? null, landAreaVerifiedAt: stamp(d.landAreaCheck, state.landAreaVerifiedAt),
      majorTowns: d.majorTowns, neighbouringStates: d.neighbouringStates, editorialNotes: d.editorialNotes ?? null,
    },
    select: { id: true },
  });
  await audit(admin.id, "STATE_GEOGRAPHY_SAVED", "State", state.id, { population: d.population, basis: d.populationBasis ?? null, year: d.populationYear ?? null });
  done(state.id);
}

/** Saves the headquarters / note / visibility / checked flag of every listed LGA at once. Names are never changed here. */
export async function saveLgasAction(formData: FormData) {
  const admin = await requireAdmin();
  const stateId = z.string().min(1).parse(formData.get("stateId"));
  const ids = z.array(z.coerce.number().int().positive()).max(60).parse(formData.getAll("id"));
  const rows = await prisma.localGovernmentArea.findMany({ where: { stateId, id: { in: ids } } });
  const byId = new Map(rows.map((r) => [r.id, r]));
  let changed = 0;
  for (const id of ids) {
    const cur = byId.get(id);
    if (!cur) continue; // an id from another state is ignored
    const v = LgaRowSchema.parse({ id, headquarters: formData.get(`hq_${id}`), note: formData.get(`note_${id}`) });
    const published = formData.get(`pub_${id}`) === "on";
    const verify = formData.get(`ver_${id}`) === "on";
    const hq = v.headquarters ?? null, note = v.note ?? null;
    const verifiedAt = verify ? (cur.verifiedAt && cur.headquarters === hq ? cur.verifiedAt : new Date()) : cur.headquarters !== hq ? null : cur.verifiedAt;
    if (cur.headquarters === hq && cur.note === note && cur.isPublished === published && (cur.verifiedAt?.getTime() ?? null) === (verifiedAt?.getTime() ?? null)) continue;
    await prisma.localGovernmentArea.update({ where: { id }, data: { headquarters: hq, note, isPublished: published, verifiedAt }, select: { id: true } });
    changed++;
  }
  await audit(admin.id, "LGAS_SAVED", "State", stateId, { rows: ids.length, changed });
  done(stateId);
}

export async function addLgaAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = LgaCreateSchema.parse(form(formData));
  const max = await prisma.localGovernmentArea.aggregate({ where: { stateId: d.stateId }, _max: { sortOrder: true } });
  const created = await prisma.localGovernmentArea.create({ data: { stateId: d.stateId, name: d.name, headquarters: d.headquarters ?? null, sortOrder: (max._max.sortOrder ?? -1) + 1 }, select: { id: true } });
  await audit(admin.id, "LGA_ADDED", "LocalGovernmentArea", String(created.id), { name: d.name });
  done(d.stateId);
}

export async function deleteLgaAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.coerce.number().int().positive().parse(formData.get("id"));
  const row = await prisma.localGovernmentArea.findUnique({ where: { id } });
  if (!row) return;
  await prisma.localGovernmentArea.delete({ where: { id } });
  await audit(admin.id, "LGA_REMOVED", "LocalGovernmentArea", String(id), { name: row.name });
  done(row.stateId);
}

export async function saveFaqAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = FaqSchema.parse(form(formData));
  const isPublished = formData.get("isPublished") === "on";
  if (d.id) {
    const row = await prisma.stateFaq.findFirst({ where: { id: d.id, stateId: d.stateId } });
    if (!row) return fail("That question does not belong to this state.");
    await prisma.stateFaq.update({ where: { id: d.id }, data: { question: d.question, answer: d.answer, sortOrder: d.sortOrder, isPublished }, select: { id: true } });
  } else {
    await prisma.stateFaq.upsert({ where: { stateId_question: { stateId: d.stateId, question: d.question } }, create: { stateId: d.stateId, question: d.question, answer: d.answer, sortOrder: d.sortOrder, isPublished }, update: { answer: d.answer, sortOrder: d.sortOrder, isPublished }, select: { id: true } });
  }
  await audit(admin.id, "STATE_FAQ_SAVED", "State", d.stateId, { question: d.question });
  done(d.stateId);
}

export async function deleteFaqAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.coerce.number().int().positive().parse(formData.get("id"));
  const row = await prisma.stateFaq.findUnique({ where: { id } });
  if (!row) return;
  await prisma.stateFaq.delete({ where: { id } });
  await audit(admin.id, "STATE_FAQ_REMOVED", "State", row.stateId, { question: row.question });
  done(row.stateId);
}

export async function saveReferenceAction(formData: FormData) {
  const admin = await requireAdmin();
  const d = ReferenceSchema.parse(form(formData));
  const data = { label: d.label, publisher: d.publisher ?? null, url: d.url ?? null, accessedOn: d.accessedOn ?? null, sortOrder: d.sortOrder };
  if (d.id) {
    const row = await prisma.stateReference.findFirst({ where: { id: d.id, stateId: d.stateId } });
    if (!row) return fail("That reference does not belong to this state.");
    await prisma.stateReference.update({ where: { id: d.id }, data, select: { id: true } });
  } else {
    await prisma.stateReference.upsert({ where: { stateId_label: { stateId: d.stateId, label: d.label } }, create: { stateId: d.stateId, ...data }, update: data, select: { id: true } });
  }
  await audit(admin.id, "STATE_REFERENCE_SAVED", "State", d.stateId, { label: d.label });
  done(d.stateId);
}

export async function deleteReferenceAction(formData: FormData) {
  const admin = await requireAdmin();
  const id = z.coerce.number().int().positive().parse(formData.get("id"));
  const row = await prisma.stateReference.findUnique({ where: { id } });
  if (!row) return;
  await prisma.stateReference.delete({ where: { id } });
  await audit(admin.id, "STATE_REFERENCE_REMOVED", "State", row.stateId, { label: row.label });
  done(row.stateId);
}
