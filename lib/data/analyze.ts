import Papa from "papaparse";
import { describe, pearson, welchT } from "@/lib/si/tools/stats";

export interface ColumnSummary { column: string; n: number; missing: number; mean: number; median: number; sd: number | null; min: number; q1: number; q3: number; max: number }

/** All numbers come from deterministic code. The LLM may *interpret* them; it never computes them. */
export function analyseCsv(csv: string, opts: { groupBy?: string; compare?: string } = {}) {
  const parsed = Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: true, dynamicTyping: false });
  const rows = parsed.data;
  if (rows.length === 0) throw new Error("The CSV has no data rows.");
  if (rows.length > 100_000) throw new Error("Too many rows (limit 100,000).");
  const columns = parsed.meta.fields ?? [];
  const num = (v: string | undefined) => { const n = Number((v ?? "").replace(/,/g, "").trim()); return v !== undefined && v.trim() !== "" && Number.isFinite(n) ? n : null; };

  const numeric: Record<string, number[]> = {};
  const summaries: ColumnSummary[] = [];
  for (const col of columns) {
    const vals = rows.map((r) => num(r[col]));
    const good = vals.filter((v): v is number => v !== null);
    if (good.length >= Math.max(3, rows.length * 0.8)) {
      numeric[col] = good;
      const d = describe(good);
      summaries.push({ column: col, n: d.n, missing: rows.length - good.length, mean: d.mean, median: d.median, sd: Number.isFinite(d.sd) ? d.sd : null, min: d.min, q1: d.q1, q3: d.q3, max: d.max });
    }
  }
  const names = Object.keys(numeric);
  const correlations: { a: string; b: string; r: number }[] = [];
  for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
    // pair only rows where both values exist
    const pairs = rows.map((r) => [num(r[names[i]]), num(r[names[j]])] as const).filter((p): p is readonly [number, number] => p[0] !== null && p[1] !== null);
    if (pairs.length >= 3) { try { correlations.push({ a: names[i], b: names[j], r: pearson(pairs.map((p) => p[0]), pairs.map((p) => p[1])) }); } catch { /* zero variance */ } }
  }

  let groups: { group: string; n: number; mean: number }[] | undefined;
  let test: { groups: [string, string]; t: number; df: number; p: number } | undefined;
  if (opts.groupBy && opts.compare) {
    if (!columns.includes(opts.groupBy) || !columns.includes(opts.compare)) throw new Error("groupBy/compare must be column names in the CSV.");
    const by = new Map<string, number[]>();
    for (const r of rows) { const v = num(r[opts.compare]); if (v !== null) by.set(r[opts.groupBy], [...(by.get(r[opts.groupBy]) ?? []), v]); }
    groups = [...by].map(([group, v]) => ({ group, n: v.length, mean: describe(v).mean }));
    const big = [...by].filter(([, v]) => v.length >= 2);
    if (big.length === 2) { const w = welchT(big[0][1], big[1][1]); test = { groups: [big[0][0], big[1][0]], t: w.t, df: w.df, p: w.p }; }
  }
  return { rows: rows.length, columns, summaries, correlations, groups, test, note: "Correlation is not causation; check assumptions (normality, independence) before relying on the t-test." };
}
