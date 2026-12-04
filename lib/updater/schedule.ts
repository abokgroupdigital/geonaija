export function intervalMonths(env: NodeJS.ProcessEnv = process.env): number {
  const n = Number(env.UPDATE_INTERVAL_MONTHS ?? 6);
  return Number.isFinite(n) && n >= 1 ? Math.floor(n) : 6;
}

export function addMonths(d: Date, months: number): Date {
  const r = new Date(d.getTime());
  const day = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + months);
  const lastDay = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(day, lastDay));
  return r;
}

/** A scheduled cycle is due when none has completed yet, or the interval has elapsed since the last one. */
export function isUpdateDue(lastCompletedAt: Date | null, now: Date, months: number): boolean {
  if (!lastCompletedAt) return true;
  return now.getTime() >= addMonths(lastCompletedAt, months).getTime();
}
