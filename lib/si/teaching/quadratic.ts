/**
 * Deterministic quadratic-equation tools. The tutor never has to trust a language model for arithmetic here:
 * the equation is parsed, solved exactly (integers, fractions, simplified surds, complex roots) and verified by code,
 * and the result is handed to the model as a [TOOL RESULT] and used to check the student's answer.
 * Pure functions, no I/O.
 */

export interface Frac { n: number; d: number } // d > 0, reduced
const gcd = (a: number, b: number): number => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
export const frac = (n: number, d = 1): Frac => { if (d === 0) throw new Error("zero denominator"); const g = gcd(n, d); const s = d < 0 ? -1 : 1; return { n: (s * n) / g, d: (s * d) / g }; };
const add = (x: Frac, y: Frac) => frac(x.n * y.d + y.n * x.d, x.d * y.d);
const neg = (x: Frac) => frac(-x.n, x.d);
export const fracToString = (x: Frac) => (x.d === 1 ? String(x.n) : `${x.n}/${x.d}`);
const toNumber = (x: Frac) => x.n / x.d;

export interface Equation { a: Frac; b: Frac; c: Frac; variable: string; source: string }

const norm = (s: string) => s.replace(/[−–—]/g, "-").replace(/[×·]/g, "*").replace(/²/g, "^2").replace(/\*\*/g, "^");

/** "1.5" → 3/2, "2/3" → 2/3, "4" → 4. */
function parseCoef(s: string): Frac | null {
  const m = /^(\d+(?:\.\d+)?)(?:\/(\d+))?$/.exec(s);
  if (!m) return null;
  const dec = m[1].includes(".") ? m[1].split(".")[1].length : 0;
  if (dec > 6) return null;
  const num = Math.round(parseFloat(m[1]) * 10 ** dec);
  const den = (m[2] ? parseInt(m[2], 10) : 1) * 10 ** dec;
  if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den) || den === 0) return null;
  return frac(num, den);
}

/** Parses one side of an equation into coefficients of v², v and 1. Parentheses and other functions are not supported (returns null). */
function parseSide(side: string, v: string): { c2: Frac; c1: Frac; c0: Frac } | null {
  const s = norm(side).toLowerCase().replace(/\s+/g, "");
  if (!s || /[()]/.test(s)) return null;
  const terms = s.match(/[+-]?[^+-]+/g);
  if (!terms || terms.join("") !== s) return null;
  let c2 = frac(0), c1 = frac(0), c0 = frac(0);
  for (const raw of terms) {
    const sign = raw.startsWith("-") ? -1 : 1;
    const body = raw.replace(/^[+-]/, "");
    const m = new RegExp(`^([0-9./]*)\\*?(?:${v}(\\^2)?)?$`).exec(body);
    if (!m || (!m[1] && !body.includes(v))) return null;
    const hasVar = body.includes(v);
    const sq = Boolean(m[2]);
    const k = m[1] === "" ? frac(1) : parseCoef(m[1]);
    if (!k) return null;
    const val = frac(sign * k.n, k.d);
    if (hasVar && sq) c2 = add(c2, val); else if (hasVar) c1 = add(c1, val); else c0 = add(c0, val);
  }
  return { c2, c1, c0 };
}

const ALLOWED = (v: string) => new RegExp(`[0-9${v}+\\-−–.,/^²*×() ]`);

/** Finds a quadratic equation in free text ("Solve 2x² + 5x - 3 = 0 please"). Returns null when there is none. */
export function parseQuadratic(text: string): Equation | null {
  const t = norm(text).toLowerCase();
  const vm = /([a-z])\s*\^\s*2/.exec(t);
  if (!vm) return null;
  const v = vm[1];
  const ok = ALLOWED(v);
  const eq = t.indexOf("=");
  const tryEq = (at: number): Equation | null => {
    let i = at - 1; while (i >= 0 && ok.test(t[i])) i--;
    let j = at + 1; while (j < t.length && ok.test(t[j])) j++;
    const left = t.slice(i + 1, at).trim().replace(/^[,.\s]+/, ""), right = t.slice(at + 1, j).trim().replace(/[,.\s]+$/, "");
    if (!left.includes(`${v}^2`) && !right.includes(`${v}^2`)) return null;
    const L = parseSide(left, v), R = parseSide(right, v);
    if (!L || !R) return null;
    return finish(L, R, `${left} = ${right}`, v);
  };
  if (eq >= 0) {
    for (let at = eq; at >= 0 && at < t.length; at = t.indexOf("=", at + 1)) { const r = tryEq(at); if (r) return r; if (at === -1) break; }
    return null;
  }
  // No "=": "solve x² - 5x + 6" / "factorise ..." means "= 0".
  if (!/\b(solve|roots?|factori[sz]e|zeros?)\b/.test(t)) return null;
  let start = vm.index; while (start > 0 && ok.test(t[start - 1])) start--;
  let end = vm.index + vm[0].length; while (end < t.length && ok.test(t[end])) end++;
  const expr = t.slice(start, end).trim().replace(/[,.\s]+$/, "");
  const L = parseSide(expr, v);
  return L ? finish(L, { c2: frac(0), c1: frac(0), c0: frac(0) }, `${expr} = 0`, v) : null;
}

function finish(L: { c2: Frac; c1: Frac; c0: Frac }, R: { c2: Frac; c1: Frac; c0: Frac }, source: string, variable: string): Equation | null {
  let a = add(L.c2, neg(R.c2)), b = add(L.c1, neg(R.c1)), c = add(L.c0, neg(R.c0));
  if (a.n === 0) return null; // not quadratic once both sides are combined
  const den = [a, b, c].reduce((m, f) => lcm(m, f.d), 1);
  if (den > 1) { a = frac(a.n * (den / a.d)); b = frac(b.n * (den / b.d)); c = frac(c.n * (den / c.d)); }
  if (![a, b, c].every((f) => Number.isSafeInteger(f.n) && Math.abs(f.n) <= 1e6)) return null;
  return { a, b, c, variable, source };
}

export interface Root { text: string; re: number; im: number }
export interface QuadraticSolution {
  a: number; b: number; c: number; variable: string; discriminant: number;
  nature: "two distinct real roots" | "one repeated real root" | "two complex conjugate roots";
  roots: Root[]; rational: boolean; steps: string[]; verification: string[];
}

export function simplifySqrt(n: number): { k: number; m: number } {
  let k = 1, m = n;
  for (let f = 2; f * f <= m; f++) while (m % (f * f) === 0) { m /= f * f; k *= f; }
  return { k, m };
}
/** "(num) / den", dropping the division when den is 1. */
const over = (num: string, den: number) => (den === 1 ? num : `(${num}) / ${den}`);
const isSquare = (n: number) => n >= 0 && Number.isInteger(Math.sqrt(n));
const signed = (n: number) => (n < 0 ? `(${n})` : String(n));

export function solveQuadratic(eq: Equation): QuadraticSolution | null {
  const A = eq.a.n, B = eq.b.n, C = eq.c.n;
  if (eq.a.d !== 1 || eq.b.d !== 1 || eq.c.d !== 1 || A === 0) return null;
  const x = eq.variable;
  const D = B * B - 4 * A * C;
  const steps: string[] = [
    `Write it as ${A}${x}² ${B < 0 ? "-" : "+"} ${Math.abs(B)}${x} ${C < 0 ? "-" : "+"} ${Math.abs(C)} = 0, so a = ${A}, b = ${B}, c = ${C}.`,
    `Discriminant: b² − 4ac = ${signed(B)}² − 4(${A})${signed(C)} = ${B * B} − ${signed(4 * A * C)} = ${D}.`,
  ];
  const roots: Root[] = [];
  let nature: QuadraticSolution["nature"];
  let rational = false;
  const den = 2 * A;
  if (D === 0) {
    nature = "one repeated real root"; rational = true;
    const r = frac(-B, den); roots.push({ text: fracToString(r), re: toNumber(r), im: 0 });
    steps.push(`The discriminant is 0, so there is one repeated root: ${x} = −b/2a = ${fracToString(r)}.`);
  } else if (D > 0 && isSquare(D)) {
    nature = "two distinct real roots"; rational = true;
    const s = Math.sqrt(D);
    const r1 = frac(-B + s, den), r2 = frac(-B - s, den);
    roots.push({ text: fracToString(r1), re: toNumber(r1), im: 0 }, { text: fracToString(r2), re: toNumber(r2), im: 0 });
    steps.push(`√${D} = ${s}.`, `${x} = (−b ± √D) / 2a = (${signed(-B)} ± ${s}) / ${den}.`, `${x} = ${fracToString(r1)} or ${x} = ${fracToString(r2)}.`);
  } else if (D > 0) {
    nature = "two distinct real roots";
    const { k, m } = simplifySqrt(D);
    const g = gcd(gcd(B, k), den);
    const [nb, nk, nd] = [-B / g, k / g, den / g];
    const sign = nd < 0 ? -1 : 1;
    const surd = `${nk === 1 ? "" : nk}√${m}`;
    const text = (pm: "+" | "-") => over(nb === 0 ? (pm === "-" ? `-${surd}` : surd) : `${sign * nb} ${pm} ${surd}`, Math.abs(nd));
    const sq = Math.sqrt(D);
    roots.push({ text: text("+"), re: (-B + sq) / den, im: 0 }, { text: text("-"), re: (-B - sq) / den, im: 0 });
    steps.push(`√${D} = ${k === 1 ? "" : `${k}`}√${m}${k === 1 ? "" : ` (because ${D} = ${k * k} × ${m})`}.`, `${x} = (${signed(-B)} ± ${surd.length ? surd : `√${D}`}) / ${den}.`, `Approximately ${x} ≈ ${roots[0].re.toFixed(4)} or ${x} ≈ ${roots[1].re.toFixed(4)}.`);
  } else {
    nature = "two complex conjugate roots";
    const { k, m } = simplifySqrt(-D);
    const g = gcd(gcd(B, k), den);
    const [nb, nk, nd] = [-B / g, k / g, den / g];
    const sign = nd < 0 ? -1 : 1;
    const im = `${nk === 1 ? "" : nk}${m === 1 ? "i" : `i√${m}`}`;
    const re = nb === 0 ? "" : `${sign * nb}`;
    const mk = (pm: "+" | "-") => over(re ? `${re} ${pm} ${im}` : `${pm === "-" ? "-" : ""}${im}`, Math.abs(nd));
    const sq = Math.sqrt(-D);
    roots.push({ text: mk("+"), re: -B / den, im: sq / Math.abs(den) }, { text: mk("-"), re: -B / den, im: -sq / Math.abs(den) });
    steps.push(`The discriminant is negative (${D}), so there are no real roots: √${D} = i√${-D}${k === 1 ? "" : ` = ${k === 1 ? "" : k}i√${m}`}.`, `${x} = (${signed(-B)} ± i√${-D}) / ${den}.`, `Roots (complex conjugates): ${roots[0].text} and ${roots[1].text}.`);
  }
  const verification: string[] = [];
  if (rational) {
    for (const r of roots) {
      const rr = r.text.includes("/") ? frac(parseInt(r.text.split("/")[0], 10), parseInt(r.text.split("/")[1], 10)) : frac(parseInt(r.text, 10));
      const val = add(add(frac(A * rr.n * rr.n, rr.d * rr.d), frac(B * rr.n, rr.d)), frac(C));
      verification.push(`${x} = ${r.text}: ${A}(${r.text})² + ${signed(B)}(${r.text}) + ${signed(C)} = ${fracToString(val)}${val.n === 0 ? " ✓" : " ✗"}`);
    }
  } else {
    const sum = roots[0].re + roots[1].re;
    const prodRe = roots[0].re * roots[1].re - roots[0].im * roots[1].im;
    verification.push(`Sum of roots = ${(+sum.toFixed(6))} should equal −b/a = ${(-B / A).toFixed(6).replace(/\.?0+$/, "")}; product = ${(+prodRe.toFixed(6))} should equal c/a = ${(C / A).toFixed(6).replace(/\.?0+$/, "")}.`);
  }
  return { a: A, b: B, c: C, variable: x, discriminant: D, nature, roots, rational, steps, verification };
}

/** The text handed to the model: exact, code-computed, and explicitly final. */
export function renderQuadraticToolResult(eq: Equation, sol: QuadraticSolution): string {
  return [
    `VERIFIED COMPUTATION by code (exact; do not recompute, explain it): equation ${eq.source}`,
    ...sol.steps, `Nature of the roots: ${sol.nature}.`, `Check: ${sol.verification.join(" | ")}`,
  ].join("\n");
}

/** Numbers in free text: "x = -3 or 1/2", "−3, 0.5". Unicode minus supported. */
export function extractNumbers(text: string): number[] {
  const t = norm(text).replace(/(\d),(\d{3})\b/g, "$1$2");
  const out: number[] = [];
  for (const m of t.matchAll(/(-?\s?\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)|(-?\s?\d+(?:\.\d+)?)/g)) {
    if (m[1] !== undefined) { const d = parseFloat(m[2]); if (d !== 0) out.push(parseFloat(m[1].replace(/\s/g, "")) / d); }
    else out.push(parseFloat(m[3].replace(/\s/g, "")));
  }
  return out;
}

export type AnswerVerdict = { verdict: "correct" | "partial" | "incorrect" | "unknown"; detail: string };

/** Compares a student's stated roots with the exact roots. Only exact (rational) roots are auto-checked. */
export function checkRoots(student: string, sol: QuadraticSolution): AnswerVerdict {
  if (!sol.rational) return { verdict: "unknown", detail: "The roots are irrational or complex, so they are not auto-checked; compare the student's surd form with the computed roots." };
  const want = sol.roots.map((r) => r.re).sort((x, y) => x - y);
  const stripped = student.replace(new RegExp(`\\b${sol.variable}\\s*=`, "gi"), " ").replace(/\b[a-z]\s*[₁₂12]\b/gi, " ");
  const got = [...new Set(extractNumbers(stripped).map((n) => +n.toFixed(9)))].sort((x, y) => x - y);
  if (got.length === 0) return { verdict: "unknown", detail: "No number found in the student's reply." };
  const eq = (x: number, y: number) => Math.abs(x - y) < 1e-6;
  const uniqWant = [...new Set(want.map((n) => +n.toFixed(9)))];
  const hits = got.filter((g) => uniqWant.some((w) => eq(g, w)));
  if (hits.length === uniqWant.length && got.length === uniqWant.length) return { verdict: "correct", detail: `Both roots match: ${sol.roots.map((r) => r.text).join(" and ")}.` };
  if (hits.length > 0 && hits.length < uniqWant.length && hits.length === got.length) return { verdict: "partial", detail: `The student gave ${hits.length} of ${uniqWant.length} roots (all given are right). Correct roots: ${sol.roots.map((r) => r.text).join(" and ")}.` };
  return { verdict: "incorrect", detail: `Correct roots: ${sol.roots.map((r) => r.text).join(" and ")}; the student answered ${got.join(", ")}.` };
}

// ── graph geometry (drawn by a React component; no SVG strings are stored or injected) ───────────
export interface ParabolaGeometry {
  width: number; height: number; path: string; xAxisY: number; yAxisX: number | null;
  ticks: { x: number; label: string }[]; roots: { x: number; y: number; label: string }[]; vertex: { x: number; y: number; label: string };
}

export function parabolaGeometry(a: number, b: number, c: number, width = 360, height = 240): ParabolaGeometry | null {
  if (![a, b, c].every(Number.isFinite) || a === 0) return null;
  const vx = -b / (2 * a), vy = c - (b * b) / (4 * a), D = b * b - 4 * a * c;
  const real = D > 0 ? [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)] : D === 0 ? [vx] : [];
  // Horizontal range: the interesting x-values (roots, vertex, the y-axis) with generous room either side.
  const marks = [vx, ...real, 0];
  let lo = Math.min(...marks), hi = Math.max(...marks);
  const span = Math.max(hi - lo, 2);
  lo -= span * 0.6; hi += span * 0.6;
  const f = (x: number) => a * x * x + b * x + c;
  // Vertical range: exactly what the curve does over that x-range (plus the axis), so nothing is ever cut off.
  const ys = Array.from({ length: 81 }, (_, i) => f(lo + ((hi - lo) * i) / 80));
  let ylo = Math.min(0, vy, ...ys), yhi = Math.max(0, vy, ...ys);
  const pad = (yhi - ylo || 1) * 0.1; ylo -= pad; yhi += pad;
  const m = 30;
  const X = (x: number) => +(m + ((x - lo) / (hi - lo)) * (width - 2 * m)).toFixed(1);
  const Y = (y: number) => +(height - m - ((y - ylo) / (yhi - ylo)) * (height - 2 * m)).toFixed(1);
  const path = Array.from({ length: 81 }, (_, i) => { const x = lo + ((hi - lo) * i) / 80; return `${i ? "L" : "M"}${X(x)} ${Y(f(x))}`; }).join(" ");
  const nice = (n: number) => String(+n.toFixed(2));
  const atRoot = real.some((r) => Math.abs(r - vx) < 1e-9);
  return {
    width, height, path, xAxisY: Y(0), yAxisX: lo <= 0 && hi >= 0 ? X(0) : null,
    ticks: [...new Set([...real, vx].map((n) => +n.toFixed(4)))].map((x) => ({ x: X(x), label: nice(x) })),
    roots: real.map((x) => ({ x: X(x), y: Y(0), label: `x = ${nice(x)}` })),
    // A repeated root IS the vertex: one marker, one label.
    vertex: { x: X(vx), y: Y(vy), label: atRoot ? "" : `vertex (${nice(vx)}, ${nice(vy)})` },
  };
}

/** "2x² + 5x − 3", "−x² + 4x + 5", "x² + 4": coefficients of 1 and terms of 0 are not written. */
export function polynomialLabel(a: number, b: number, c: number): string {
  const n = (v: number) => String(+v.toFixed(4)).replace("-", "−");
  const term = (v: number, sym: string, first: boolean) => {
    if (v === 0) return "";
    const abs = Math.abs(v), mag = abs === 1 && sym ? "" : n(abs);
    return `${v < 0 ? (first ? "−" : " − ") : first ? "" : " + "}${mag}${sym}`;
  };
  const s = term(a, "x²", true) + term(b, "x", !term(a, "x²", true)) + term(c, "", !term(a, "x²", true) && !term(b, "x", true));
  return s || "0";
}
