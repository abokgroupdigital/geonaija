export interface BudgetInput { totalNaira: number; days: number; travellers?: number; style?: "budget" | "standard" | "comfort" }
export interface BudgetBreakdown {
  totalNaira: number;
  perDayNaira: number;
  lines: { category: string; naira: number; percent: number }[];
  contingencyNaira: number;
  warnings: string[];
}

const SPLIT: Record<NonNullable<BudgetInput["style"]>, [string, number][]> = {
  budget: [["Accommodation", 0.3], ["Food", 0.25], ["Local transport", 0.2], ["Activities & entry fees", 0.1]],
  standard: [["Accommodation", 0.35], ["Food", 0.22], ["Local transport", 0.18], ["Activities & entry fees", 0.1]],
  comfort: [["Accommodation", 0.38], ["Food", 0.2], ["Local transport", 0.14], ["Activities & entry fees", 0.12]],
};

/** Deterministic naira budget split. Always sums exactly to the total, with a 10% contingency. */
export function splitBudget(i: BudgetInput): BudgetBreakdown {
  if (!(i.totalNaira > 0)) throw new Error("Budget must be greater than zero");
  if (!Number.isInteger(i.days) || i.days < 1 || i.days > 30) throw new Error("Days must be a whole number from 1 to 30");
  const travellers = i.travellers ?? 1;
  if (!Number.isInteger(travellers) || travellers < 1 || travellers > 20) throw new Error("Travellers must be 1-20");
  const style = i.style ?? "standard";
  const total = Math.round(i.totalNaira);
  const contingency = Math.round(total * 0.1);
  const lines = SPLIT[style].map(([category, share]) => ({ category, naira: Math.round(total * share), percent: Math.round(share * 100) }));
  const used = lines.reduce((a, l) => a + l.naira, 0) + contingency;
  const intercity = total - used; // remainder = inter-city transport, so the sum is exact
  lines.push({ category: "Inter-city transport", naira: intercity, percent: Math.round((intercity / total) * 100) });

  const perPersonPerDay = total / travellers / i.days;
  const warnings: string[] = [];
  if (perPersonPerDay < 15_000) warnings.push("This is a very tight budget per person per day; expect basic lodging and limited activities.");
  if (intercity < 0) warnings.push("Budget split is inconsistent.");
  return { totalNaira: total, perDayNaira: Math.round(total / i.days), lines, contingencyNaira: contingency, warnings };
}

export function formatNaira(n: number) { return "₦" + Math.round(n).toLocaleString("en-NG"); }

// ── Day-by-day planning allocation ────────────────────────────────────────
export interface TripBudgetRow { category: string; perDay: number[]; total: number }
export interface TripBudget {
  days: number;
  nights: number;
  totalNaira: number;
  rows: TripBudgetRow[];
  /** Spend per day (every row except the emergency allowance, which is held back and not assigned to a day). */
  dayTotals: number[];
  emergencyNaira: number;
  grandTotal: number;
}

/** Share of the budget per category. These are PLANNING ALLOCATIONS, not price quotes — they say how to divide the money, not what anything costs. */
const SHARES: Record<NonNullable<BudgetInput["style"]>, { key: string; share: number }[]> = {
  budget: [{ key: "transport", share: 0.22 }, { key: "stay", share: 0.28 }, { key: "meals", share: 0.22 }, { key: "local", share: 0.1 }, { key: "fees", share: 0.04 }, { key: "activities", share: 0.04 }, { key: "emergency", share: 0.1 }],
  standard: [{ key: "transport", share: 0.2 }, { key: "stay", share: 0.3 }, { key: "meals", share: 0.22 }, { key: "local", share: 0.1 }, { key: "fees", share: 0.04 }, { key: "activities", share: 0.04 }, { key: "emergency", share: 0.1 }],
  comfort: [{ key: "transport", share: 0.18 }, { key: "stay", share: 0.34 }, { key: "meals", share: 0.2 }, { key: "local", share: 0.1 }, { key: "fees", share: 0.04 }, { key: "activities", share: 0.04 }, { key: "emergency", share: 0.1 }],
};
const LABEL: Record<string, string> = {
  transport: "Inter-city transport", stay: "Accommodation", meals: "Meals", local: "Local transport", fees: "Entrance fees", activities: "Activities & guides", emergency: "Emergency allowance",
};

/** Splits `amount` into `parts` whole-naira pieces that sum EXACTLY to amount (remainder goes to the first pieces). */
export function spreadExactly(amount: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return weights.map(() => 0);
  const raw = weights.map((w) => (amount * w) / sum);
  const out = raw.map(Math.floor);
  let rest = amount - out.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => ({ i, frac: r - Math.floor(r) })).sort((a, b) => b.frac - a.frac || a.i - b.i);
  for (let k = 0; rest > 0; k = (k + 1) % order.length, rest--) out[order[k].i]++;
  return out;
}

/** Deterministic, internally consistent budget table: every row and column sums exactly to the budget. */
export function buildTripBudget(i: BudgetInput): TripBudget {
  splitBudget(i); // same validation as the simple split
  const total = Math.round(i.totalNaira);
  const days = i.days;
  const nights = Math.max(0, days - 1);
  const shares = SHARES[i.style ?? "standard"];
  // Without a night there is nothing to book: that share moves to meals.
  const eff = shares.map((s) => (s.key === "stay" && nights === 0 ? { ...s, share: 0 } : s.key === "meals" && nights === 0 ? { ...s, share: s.share + shares.find((x) => x.key === "stay")!.share } : s));
  const cat = spreadExactly(total, eff.map((s) => s.share));
  const amount = (key: string) => cat[eff.findIndex((s) => s.key === key)];
  const ones = Array(days).fill(1) as number[];
  const weightsFor = (key: string): number[] => {
    if (key === "stay") return ones.map((_, d) => (d < nights ? 1 : 0)); // nights 1..days-1
    if (key === "transport") return ones.map((_, d) => (days === 1 ? 1 : d === 0 || d === days - 1 ? 1 : 0)); // arrive + return
    return ones;
  };
  const rows: TripBudgetRow[] = eff.filter((s) => s.key !== "emergency").map((s) => {
    const perDay = spreadExactly(amount(s.key), weightsFor(s.key));
    return { category: LABEL[s.key], perDay, total: perDay.reduce((a, b) => a + b, 0) };
  });
  const dayTotals = ones.map((_, d) => rows.reduce((a, r) => a + r.perDay[d], 0));
  const emergency = amount("emergency");
  return { days, nights, totalNaira: total, rows, dayTotals, emergencyNaira: emergency, grandTotal: dayTotals.reduce((a, b) => a + b, 0) + emergency };
}

/** Markdown table. Code-generated so the figures can never disagree with each other. */
export function renderTripBudgetTable(b: TripBudget): string {
  const head = ["Category", ...Array.from({ length: b.days }, (_, d) => `Day ${d + 1}`), "Total"];
  const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
  const out = [line(head), line(head.map((_, i) => (i === 0 ? ":--" : "--:")))];
  for (const r of b.rows) out.push(line([r.category, ...r.perDay.map((v) => (v ? formatNaira(v) : "—")), formatNaira(r.total)]));
  out.push(line(["**Daily subtotal**", ...b.dayTotals.map((v) => `**${formatNaira(v)}**`), `**${formatNaira(b.dayTotals.reduce((a, c) => a + c, 0))}**`]));
  out.push(line(["Emergency allowance (held back)", ...Array(b.days).fill("—"), formatNaira(b.emergencyNaira)]));
  out.push(line(["**Overall trip total**", ...Array(b.days).fill(""), `**${formatNaira(b.grandTotal)}**`]));
  return out.join("\n");
}
