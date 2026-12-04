/** Pulls the trip's hard numbers out of a free-text request so arithmetic is done by code, never by the model. */
const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fourteen: 14 };

export function parseDays(text: string): number | null {
  const t = text.toLowerCase();
  const m = /\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fourteen)[- ]?(?:day|days|night|nights)\b/.exec(t);
  if (m) {
    const n = /^\d/.test(m[1]) ? Number(m[1]) : WORDS[m[1]];
    // "3 nights" means a 4-day trip.
    const days = /night/.test(m[0]) ? n + 1 : n;
    return days >= 1 && days <= 30 ? days : null;
  }
  if (/\bweek(?:end)?\b/.test(t)) return /\bweekend\b/.test(t) ? 2 : 7;
  return null;
}

/** ₦300,000 · N300,000 · NGN 300000 · 300k · ₦1.5m · 300,000 naira → whole naira, or null. */
export function parseBudgetNaira(text: string): number | null {
  const t = text.replace(/\u20A6/g, "₦");
  const re = /(?:₦|\bngn\b|\bnaira\b|\bn(?=\d))\s*([\d][\d,]*(?:\.\d+)?)\s*(k|m|million|thousand)?|([\d][\d,]*(?:\.\d+)?)\s*(k|m|million|thousand)?\s*(?:naira|ngn)\b/i;
  const m = re.exec(t);
  if (!m) return null;
  const num = Number((m[1] ?? m[3]).replace(/,/g, ""));
  const unit = (m[2] ?? m[4] ?? "").toLowerCase();
  if (!Number.isFinite(num)) return null;
  const mult = unit === "k" || unit === "thousand" ? 1_000 : unit === "m" || unit === "million" ? 1_000_000 : 1;
  const v = Math.round(num * mult);
  return v >= 1_000 && v <= 1_000_000_000 ? v : null;
}

export function parseTravellers(text: string): number | null {
  const t = text.toLowerCase();
  const m = /\b(?:for|with)\s+(\d{1,2}|two|three|four|five|six)\s+(?:people|persons|travell?ers|adults|of us)\b/.exec(t);
  if (m) { const n = /^\d/.test(m[1]) ? Number(m[1]) : WORDS[m[1]]; return n >= 1 && n <= 20 ? n : null; }
  if (/\b(solo|alone|by myself|just me)\b/.test(t)) return 1;
  if (/\b(couple|honeymoon)\b/.test(t)) return 2;
  return null;
}
