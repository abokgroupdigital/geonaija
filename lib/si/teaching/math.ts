/**
 * Exact maths for the teaching engine. Answer keys and worked values come from here, never from a language model:
 * BigInt rationals mean there is no floating-point drift, and every root is verified by substitution.
 */

const gcd = (a: bigint, b: bigint): bigint => { a = a < BigInt(0) ? -a : a; b = b < BigInt(0) ? -b : b; while (b) [a, b] = [b, a % b]; return a || BigInt(1); };

export class Frac {
  readonly n: bigint; readonly d: bigint;
  constructor(n: bigint | number, d: bigint | number = BigInt(1)) {
    let nn = BigInt(n), dd = BigInt(d);
    if (dd === BigInt(0)) throw new Error("Division by zero");
    if (dd < BigInt(0)) { nn = -nn; dd = -dd; }
    const g = gcd(nn, dd); this.n = nn / g; this.d = dd / g;
  }
  add(o: Frac) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o: Frac) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o: Frac) { return new Frac(this.n * o.n, this.d * o.d); }
  div(o: Frac) { return new Frac(this.n * o.d, this.d * o.n); }
  neg() { return new Frac(-this.n, this.d); }
  isZero() { return this.n === BigInt(0); }
  isInt() { return this.d === BigInt(1); }
  sign() { return this.n === BigInt(0) ? 0 : this.n < BigInt(0) ? -1 : 1; }
  eq(o: Frac) { return this.n === o.n && this.d === o.d; }
  num() { return Number(this.n) / Number(this.d); }
  toString() { return this.d === BigInt(1) ? `${this.n}` : `${this.n}/${this.d}`; }
}
export const F = (n: bigint | number, d: bigint | number = BigInt(1)) => new Frac(n, d);

/** "3", "-2", "0.25", "3/4", "-1/2", "1.5/3" → Frac, or null. */
export function parseFrac(raw: string): Frac | null {
  const s = raw.trim().replace(/[−–—]/g, "-").replace(/\s+/g, "");
  const m = /^([+-]?)(\d+(?:\.\d+)?)(?:\/(\d+(?:\.\d+)?))?$/.exec(s);
  if (!m) return null;
  const dec = (t: string): Frac => { const [i, f = ""] = t.split("."); return new Frac(BigInt(i + f), BigInt(10) ** BigInt(f.length)); };
  const v = dec(m[2]); const den = m[3] ? dec(m[3]) : F(1);
  if (den.isZero()) return null;
  const q = v.div(den);
  return m[1] === "-" ? q.neg() : q;
}

// ---------- reading an equation out of free text ----------

type Poly = Map<number, Frac>; // degree → coefficient
const NORM = (t: string) => t.replace(/[−–—]/g, "-").replace(/[×·]/g, "*").replace(/²/g, "^2").replace(/³/g, "^3").replace(/\u00a0/g, " ");

/** Tokens of a maths run: numbers, letter-runs and operators. Everything else (commas, words' punctuation) is dropped. */
const tok = (s: string) => s.match(/\d+(?:\.\d+)?|[a-zA-Z]+|[+\-*/^()=]/g) ?? [];

/** The maths immediately left of an "=": stops at the first real word (2+ letters), so "Solve 2x^2+5x-3" yields "2x^2+5x-3". */
function leftRun(tokens: string[]): string[] {
  const out: string[] = [];
  for (let i = tokens.length - 1; i >= 0; i--) {
    const t = tokens[i];
    if (/^[a-zA-Z]{2,}$/.test(t)) break;
    out.unshift(t);
  }
  while (out.length && /^[*/^]$/.test(out[0])) out.shift();
  return out;
}
function rightRun(tokens: string[]): string[] {
  const out: string[] = [];
  for (const t of tokens) { if (/^[a-zA-Z]{2,}$/.test(t) || t === "=") break; out.push(t); }
  while (out.length && /^[+\-*/^]$/.test(out[out.length - 1])) out.pop();
  return out;
}

/** Parses a side like ["2","x","^","2","+","5","x","-","3"] into a polynomial in one variable. No brackets (returns null). */
function parseSide(t: string[]): { poly: Poly; variable: string | null } | null {
  if (t.length === 0 || t.includes("(") || t.includes(")")) return null;
  const poly: Poly = new Map(); let variable: string | null = null; let i = 0;
  const addTo = (deg: number, c: Frac) => poly.set(deg, (poly.get(deg) ?? F(0)).add(c));
  while (i < t.length) {
    let sign = 1;
    while (i < t.length && (t[i] === "+" || t[i] === "-")) { if (t[i] === "-") sign = -sign; i++; }
    if (i >= t.length) return null;
    let coef: Frac | null = null;
    if (/^\d/.test(t[i])) {
      coef = parseFrac(t[i]); i++;
      if (t[i] === "/" && /^\d/.test(t[i + 1] ?? "")) { const d = parseFrac(t[i + 1]); if (!d || d.isZero()) return null; coef = coef!.div(d); i += 2; }
    }
    if (t[i] === "*") i++;
    if (i < t.length && /^[a-zA-Z]$/.test(t[i])) {
      const v = t[i].toLowerCase(); if (variable && variable !== v) return null; variable = v; i++;
      let deg = 1;
      if (t[i] === "^") { const p = Number(t[i + 1]); if (!Number.isInteger(p) || p < 0 || p > 4) return null; deg = p; i += 2; }
      addTo(deg, (coef ?? F(1)).mul(F(sign)));
    } else if (coef) addTo(0, coef.mul(F(sign)));
    else return null;
    if (i < t.length && !/^[+\-]$/.test(t[i])) return null; // juxtaposition we do not understand (e.g. "x y", "2(x+1)")
  }
  return { poly, variable };
}

export interface Quadratic { a: Frac; b: Frac; c: Frac; variable: string; source: string }

/** Finds the first quadratic equation in a piece of text ("Solve 2x² + 5x − 3 = 0 please" → a=2, b=5, c=-3). */
export function findQuadratic(text: string): Quadratic | null {
  const norm = NORM(text);
  for (let eq = norm.indexOf("="); eq !== -1; eq = norm.indexOf("=", eq + 1)) {
    const left = leftRun(tok(norm.slice(0, eq))), right = rightRun(tok(norm.slice(eq + 1)));
    const l = parseSide(left), r = parseSide(right.length ? right : ["0"]);
    if (!l || !r) continue;
    const variable = l.variable ?? r.variable; if (!variable) continue;
    if (l.variable && r.variable && l.variable !== r.variable) continue;
    const co = (d: number) => (l.poly.get(d) ?? F(0)).sub(r.poly.get(d) ?? F(0));
    if ([...l.poly.keys(), ...r.poly.keys()].some((d) => d > 2)) continue;
    const a = co(2), b = co(1), c = co(0);
    if (a.isZero()) continue;
    return { a, b, c, variable, source: `${left.join("")}=${right.join("") || "0"}` };
  }
  return null;
}

// ---------- solving ----------

const isqrt = (n: bigint): bigint => { if (n < BigInt(2)) return n; let x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + BigInt(1)) * (x + BigInt(1)) <= n) x++; return x; };
/** √n = k√m with m square-free. */
function simplifySqrt(n: bigint): { k: bigint; m: bigint } {
  let k = BigInt(1), m = n;
  for (let f = BigInt(2); f * f <= m; f++) while (m % (f * f) === BigInt(0)) { m /= f * f; k *= f; }
  return { k, m };
}
const lcm = (a: bigint, b: bigint) => (a / gcd(a, b)) * b;

export interface QuadraticFacts {
  a: Frac; b: Frac; c: Frac; D: Frac;
  kind: "two-real" | "repeated" | "complex";
  rational: boolean;
  roots: Frac[];                 // exact rational roots (empty when irrational / complex)
  exact: string[];               // exact roots as text, e.g. "1/2", "(-5+√17)/4", "-1/2 + (√7/2)i"
  decimals: string[];            // numeric approximations (complex: "re ± im i")
  substitution: string[];        // exact check lines for rational roots
  vertex: { x: Frac; y: Frac };
  standard: string;              // "2x² + 5x - 3 = 0"
  discriminantWorking: string;   // "5² − 4(2)(−3) = 25 + 24 = 49"
}

const sup = (v: string) => `${v}²`;
const term = (c: Frac, v: string, first: boolean): string => {
  const abs = c.sign() < 0 ? c.neg() : c; const s = c.sign() < 0 ? "-" : "+";
  const body = v === "" ? abs.toString() : abs.eq(F(1)) ? v : `${abs.isInt() ? abs.toString() : `(${abs})`}${v}`;
  return first ? `${c.sign() < 0 ? "-" : ""}${body}` : ` ${s} ${body}`;
};
export function standardForm(a: Frac, b: Frac, c: Frac, v = "x"): string {
  let out = term(a, sup(v), true);
  if (!b.isZero()) out += term(b, v, false);
  if (!c.isZero()) out += term(c, "", false);
  return `${out} = 0`;
}

const paren = (f: Frac) => (f.sign() < 0 ? `(${f})` : `${f}`);
const evalQ = (a: Frac, b: Frac, c: Frac, x: Frac) => a.mul(x).mul(x).add(b.mul(x)).add(c);
const n2 = (x: number) => (Math.abs(x) < 1e-12 ? 0 : x).toFixed(4).replace(/\.?0+$/, "");

export function solveQuadratic(a0: Frac, b0: Frac, c0: Frac, v = "x"): QuadraticFacts {
  if (a0.isZero()) throw new Error("Not a quadratic: a = 0");
  const D = b0.mul(b0).sub(F(4).mul(a0).mul(c0));
  const two_a = F(2).mul(a0);
  const vertexX = b0.neg().div(two_a);
  const vertex = { x: vertexX, y: evalQ(a0, b0, c0, vertexX) };
  const discriminantWorking = `${paren(b0)}² − 4(${a0})(${c0}) = ${b0.mul(b0)} ${F(4).mul(a0).mul(c0).sign() < 0 ? "+" : "−"} ${(() => { const p = F(4).mul(a0).mul(c0); return p.sign() < 0 ? p.neg() : p; })()} = ${D}`.replace(`${paren(b0)}²`, `${paren(b0)}²`);
  const base = { a: a0, b: b0, c: c0, D, vertex, standard: standardForm(a0, b0, c0, v), discriminantWorking };

  if (D.sign() === 0) {
    const r = b0.neg().div(two_a);
    return { ...base, kind: "repeated", rational: true, roots: [r], exact: [r.toString()], decimals: [n2(r.num())], substitution: [`${standardForm(a0, b0, c0, v).replace(/ = 0$/, "")} at ${v} = ${r}: ${evalQ(a0, b0, c0, r)}`] };
  }
  if (D.sign() > 0) {
    // D is a Frac; √D is rational iff n and d are perfect squares.
    const sn = isqrt(D.n), sd = isqrt(D.d);
    if (sn * sn === D.n && sd * sd === D.d) {
      const s = new Frac(sn, sd);
      const r1 = b0.neg().add(s).div(two_a), r2 = b0.neg().sub(s).div(two_a);
      const roots = [r1, r2].sort((p, q) => p.num() - q.num());
      return { ...base, kind: "two-real", rational: true, roots, exact: roots.map(String), decimals: roots.map((r) => n2(r.num())), substitution: roots.map((r) => `${v} = ${r}: ${evalQ(a0, b0, c0, r)}`) };
    }
    // Irrational: clear denominators so D is an integer, then simplify √D = k√m.
    const L = lcm(lcm(a0.d, b0.d), c0.d); const A = a0.mul(F(L)), B = b0.mul(F(L)), C = c0.mul(F(L));
    const Di = B.n * B.n - BigInt(4) * A.n * C.n; const { k, m } = simplifySqrt(Di); const den = BigInt(2) * A.n; let bn = -B.n; let kk = k; let dd = den;
    const g = gcd(gcd(bn, kk), dd); bn /= g; kk /= g; dd /= g; if (dd < BigInt(0)) { dd = -dd; bn = -bn; kk = -kk; }
    const root = (sg: "+" | "-") => {
      const surd = `${kk === BigInt(1) ? "" : kk}√${m}`;
      const numer = bn === BigInt(0) ? (sg === "+" ? surd : `-${surd}`) : `${bn}${sg}${surd}`;
      if (dd === BigInt(1)) return bn === BigInt(0) ? numer : `(${numer})`;
      return `(${numer})/${dd}`;
    };
    const approx = (sg: 1 | -1) => (Number(-B.n) + sg * Math.sqrt(Number(Di))) / Number(den);
    return { ...base, kind: "two-real", rational: false, roots: [], exact: [root("+"), root("-")], decimals: [n2(approx(1)), n2(approx(-1))], substitution: [] };
  }
  // D < 0: complex conjugate pair re ± im·i
  const re = b0.neg().div(two_a);
  const L = lcm(lcm(a0.d, b0.d), c0.d); const A = a0.mul(F(L)), B = b0.mul(F(L)), C = c0.mul(F(L));
  const Di = BigInt(4) * A.n * C.n - B.n * B.n; const { k, m } = simplifySqrt(Di); const den = BigInt(2) * A.n;
  const imq = new Frac(k, den < BigInt(0) ? -den : den);
  const imText = m === BigInt(1) ? `${imq}` : `${imq.eq(F(1)) ? "" : imq.n === BigInt(1) ? "" : imq.n}√${m}${imq.d === BigInt(1) ? "" : `/${imq.d}`}`;
  const reText = re.isZero() ? "" : `${re}`;
  const exact = [`${reText}${reText ? " + " : ""}${imText}i`, `${reText}${reText ? " - " : "-"}${imText}i`];
  const imNum = Math.sqrt(Number(Di)) / Math.abs(Number(den));
  return { ...base, kind: "complex", rational: false, roots: [], exact, decimals: [`${n2(re.num())} + ${n2(imNum)}i`, `${n2(re.num())} - ${n2(imNum)}i`], substitution: [] };
}

export const describeKind = (f: QuadraticFacts) =>
  f.kind === "repeated" ? "one repeated real root (D = 0)" : f.kind === "two-real" ? "two distinct real roots (D > 0)" : "no real roots: two complex conjugate roots (D < 0)";

/** The text block injected into the model's context: exact values it must use, never recompute. */
export function renderQuadraticFacts(f: QuadraticFacts, v = "x"): string {
  const lines = [
    `QUADRATIC FACTS (exact, computed by GeoNaija code: use these values exactly and do not recompute them)`,
    `Standard form: ${f.standard}`,
    `a = ${f.a}, b = ${f.b}, c = ${f.c}`,
    `Discriminant D = b² − 4ac = ${f.discriminantWorking}`,
    `Nature of roots: ${describeKind(f)}`,
    `Roots (exact): ${f.exact.map((r) => `${v} = ${r}`).join(" ; ")}${f.rational ? "" : `   (decimals: ${f.decimals.join(" ; ")})`}`,
  ];
  if (f.substitution.length) lines.push(`Check by substitution (value of ${f.standard.replace(/ = 0$/, "")}): ${f.substitution.join(" ; ")}`);
  lines.push(`Vertex: (${f.vertex.x}, ${f.vertex.y}); y-intercept: ${f.c}`);
  return lines.join("\n");
}
