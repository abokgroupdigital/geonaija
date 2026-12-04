import { coerceValue, valuesEqual } from "./policy";

export type PlanResult<T> = ({ ok: true } & T) | { ok: false; reason: "STALE" | "INVALID" | "NOT_LATEST" | "NOT_APPLICABLE"; detail: string };

/** Decides whether an approved change can still be applied safely. Pure — the DB layer executes the plan. */
export function planApply(p: {
  entityType: string;
  field: string;
  currentValue: unknown;
  oldValue: unknown;
  proposedValue: unknown;
  latestVersion: number;
}): PlanResult<{ newValue: string | number | string[]; version: number }> {
  if (!valuesEqual(p.currentValue, p.oldValue)) {
    return { ok: false, reason: "STALE", detail: "The live value changed after this proposal was created; re-run the update or review manually." };
  }
  try {
    const newValue = coerceValue(p.entityType, p.field, p.proposedValue);
    return { ok: true, newValue, version: p.latestVersion + 1 };
  } catch (e) {
    return { ok: false, reason: "INVALID", detail: e instanceof Error ? e.message : String(e) };
  }
}

/**
 * Rollback restores a version's oldValue as a NEW version — history is never deleted.
 * Only the latest version of a field can be rolled back, otherwise we would silently
 * clobber later approved changes.
 */
export function planRollback(p: {
  currentValue: unknown;
  target: { version: number; oldValue: unknown; newValue: unknown };
  latestVersion: number;
}): PlanResult<{ restoreValue: unknown; version: number }> {
  if (p.target.version !== p.latestVersion) {
    return { ok: false, reason: "NOT_LATEST", detail: "Only the most recent version of a field can be rolled back. Roll back newer versions first." };
  }
  if (!valuesEqual(p.currentValue, p.target.newValue)) {
    return { ok: false, reason: "STALE", detail: "The live value no longer matches this version." };
  }
  if (p.target.oldValue === null || p.target.oldValue === undefined) {
    return { ok: false, reason: "NOT_APPLICABLE", detail: "This version has no previous value to restore." };
  }
  return { ok: true, restoreValue: p.target.oldValue, version: p.latestVersion + 1 };
}
