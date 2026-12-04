import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { getFieldPolicy } from "./policy";
import { planApply, planRollback } from "./versioning";

/** For optional Json columns: null → SQL NULL. */
export const toJson = (v: unknown) => (v === null || v === undefined ? Prisma.DbNull : (v as Prisma.InputJsonValue));
/** For required Json columns: null → JSON null. */
export const toJsonReq = (v: unknown) => (v === null || v === undefined ? Prisma.JsonNull : (v as Prisma.InputJsonValue));

export async function audit(actorId: string | null, action: string, entityType?: string, entityId?: string, meta?: unknown) {
  await prisma.auditLog.create({ data: { actorId, action, entityType, entityId, meta: meta === undefined ? undefined : (meta as Prisma.InputJsonValue) } });
}

export type ApplyResult = { applied: true; version: number } | { applied: false; reason: string };

/** Applies an AUTO_APPROVED / APPROVED change inside one transaction: live value + version row + status. */
export async function applyChange(changeId: string, actorId: string, approvedBy: string): Promise<ApplyResult> {
  return prisma.$transaction(async (tx) => {
    const change = await tx.proposedChange.findUnique({ where: { id: changeId }, include: { cycle: true } });
    if (!change) throw new Error("Proposed change not found");
    if (change.cycle.dryRun) throw new Error("Dry-run changes can never be applied");
    if (change.status !== "AUTO_APPROVED" && change.status !== "APPROVED") throw new Error(`Change is ${change.status}, not approved`);
    if (change.entityType !== "State" || !getFieldPolicy("State", change.field)) throw new Error("Field is not updatable");

    const state = await tx.state.findUnique({ where: { id: change.entityId } });
    if (!state) throw new Error("Target record no longer exists");
    const latest = await tx.dataVersion.findFirst({ where: { entityType: change.entityType, entityId: change.entityId, field: change.field }, orderBy: { version: "desc" } });
    const current = (state as Record<string, unknown>)[change.field];

    const plan = planApply({ entityType: change.entityType, field: change.field, currentValue: current, oldValue: change.oldValue, proposedValue: change.proposedValue, latestVersion: latest?.version ?? 0 });
    if (!plan.ok) {
      await tx.proposedChange.update({ where: { id: changeId }, data: { status: "NEEDS_HUMAN_REVIEW", decisionReason: `${plan.reason}: ${plan.detail}` } });
      return { applied: false as const, reason: `${plan.reason}: ${plan.detail}` };
    }

    await tx.state.update({ where: { id: change.entityId }, data: { [change.field]: plan.newValue } });
    await tx.dataVersion.create({
      data: {
        entityType: change.entityType, entityId: change.entityId, field: change.field, version: plan.version,
        oldValue: toJson(current), newValue: toJsonReq(plan.newValue), changeId, cycleId: change.cycleId,
        sourceUrls: change.sourceUrls, approvedBy,
      },
    });
    await tx.proposedChange.update({ where: { id: changeId }, data: { status: "APPLIED", appliedAt: new Date() } });
    await tx.auditLog.create({ data: { actorId, action: "CHANGE_APPLIED", entityType: change.entityType, entityId: change.entityId, meta: { changeId, field: change.field, version: plan.version, approvedBy } } });
    return { applied: true as const, version: plan.version };
  });
}

/** Human review decision. Approving an AUTO/PENDING-review change applies it immediately. */
export async function humanDecision(changeId: string, reviewerId: string, action: "APPROVE" | "REJECT", note?: string): Promise<ApplyResult | { applied: false; reason: "REJECTED" }> {
  const change = await prisma.proposedChange.findUnique({ where: { id: changeId }, include: { cycle: true } });
  if (!change) throw new Error("Proposed change not found");
  if (change.cycle.dryRun) throw new Error("Dry-run changes cannot be reviewed or applied");
  if (change.status !== "NEEDS_HUMAN_REVIEW") throw new Error(`Change is ${change.status}; only NEEDS_HUMAN_REVIEW changes can be decided`);

  await prisma.reviewAction.create({ data: { changeId, reviewerId, action, note } });
  await prisma.proposedChange.update({
    where: { id: changeId },
    data: { status: action === "APPROVE" ? "APPROVED" : "REJECTED", reviewedBy: reviewerId, reviewedAt: new Date(), decisionReason: note ?? change.decisionReason },
  });
  await audit(reviewerId, action === "APPROVE" ? "CHANGE_APPROVED" : "CHANGE_REJECTED", "ProposedChange", changeId, { note });
  if (action === "REJECT") return { applied: false, reason: "REJECTED" };
  return applyChange(changeId, reviewerId, reviewerId);
}

export async function rollbackVersion(versionId: string, actorId: string, note?: string): Promise<ApplyResult> {
  return prisma.$transaction(async (tx) => {
    const target = await tx.dataVersion.findUnique({ where: { id: versionId } });
    if (!target) throw new Error("Version not found");
    if (target.entityType !== "State" || !getFieldPolicy("State", target.field)) throw new Error("Field is not updatable");
    const state = await tx.state.findUnique({ where: { id: target.entityId } });
    if (!state) throw new Error("Target record no longer exists");
    const latest = await tx.dataVersion.findFirst({ where: { entityType: target.entityType, entityId: target.entityId, field: target.field }, orderBy: { version: "desc" } });
    const plan = planRollback({ currentValue: (state as Record<string, unknown>)[target.field], target: { version: target.version, oldValue: target.oldValue, newValue: target.newValue }, latestVersion: latest?.version ?? 0 });
    if (!plan.ok) return { applied: false as const, reason: `${plan.reason}: ${plan.detail}` };

    await tx.state.update({ where: { id: target.entityId }, data: { [target.field]: plan.restoreValue as never } });
    await tx.dataVersion.create({
      data: {
        entityType: target.entityType, entityId: target.entityId, field: target.field, version: plan.version,
        oldValue: toJson(target.newValue), newValue: toJsonReq(plan.restoreValue), changeId: target.changeId, cycleId: target.cycleId,
        sourceUrls: target.sourceUrls, approvedBy: actorId, rollbackOfId: target.id,
      },
    });
    if (target.changeId) await tx.proposedChange.update({ where: { id: target.changeId }, data: { status: "ROLLED_BACK" } });
    await tx.auditLog.create({ data: { actorId, action: "VERSION_ROLLED_BACK", entityType: target.entityType, entityId: target.entityId, meta: { versionId, field: target.field, newVersion: plan.version, note } } });
    return { applied: true as const, version: plan.version };
  });
}

/** "Why did GeoNaija change this?" — full trace from a DataVersion back to evidence, verifiers and human decision. */
export async function explainVersion(versionId: string) {
  const v = await prisma.dataVersion.findUnique({ where: { id: versionId }, include: { change: { include: { snapshot: { include: { source: true } }, verifications: { orderBy: { verifierIndex: "asc" } }, reviews: true, cycle: true } } } });
  return v;
}
