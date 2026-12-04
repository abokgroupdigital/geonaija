/**
 * Reads an equation aloud in plain English, for beginners who cannot yet read the notation:
 *   2x^2 - 5x - 3  →  "Two multiplied by x squared, minus five multiplied by x, minus three."
 * Deterministic and conservative: it understands numbers, letters, + − ± × ÷, powers, fractions, roots, brackets,
 * trigonometric functions, simple integrals and the relations = < > ≤ ≥ ≠. Anything else (matrices, limits, sums…)
 * returns null and the answer's own wording stands. Never guesses.
 */

class Unsupported extends Error {}

const ONES = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function intWords(n: number): string {
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? `-${ONES[n % 10]}` : "");
  if (n < 1000) return `${ONES[Math.floor(n / 100)]} hundred${n % 100 ? ` and ${intWords(n % 100)}` : ""}`;
  return String(n);
}
export function numberWords(s: string): string {
  const [i, d] = s.split(".");
  const head = i.length <= 3 ? intWords(Number(i)) : i;
  return d ? `${head} point ${d.split("").map((c) => ONES[Number(c)]).join(" ")}` : head;
}

const GREEK: Record<string, string> = { pi: "pi", theta: "theta", alpha: "alpha", beta: "beta", gamma: "gamma", delta: "delta", lambda: "lambda", mu: "mu", sigma: "sigma", omega: "omega", phi: "phi", epsilon: "epsilon", Delta: "delta", infty: "infinity" };
const FUNC: Record<string, string> = { sin: "sine", cos: "cosine", tan: "tangent", cot: "cotangent", sec: "secant", csc: "cosecant", log: "log", ln: "natural log", arcsin: "inverse sine", arccos: "inverse cosine", arctan: "inverse tangent", sinh: "hyperbolic sine", cosh: "hyperbolic cosine", tanh: "hyperbolic tangent" };
const REL: Record<string, string> = { "=": "equals", "<": "is less than", ">": "is greater than", le: "is less than or equal to", ge: "is greater than or equal to", ne: "is not equal to" };

type Tok = { t: "num" | "var" | "cmd" | "sym"; v: string };

function tokenize(src: string): Tok[] {
  const s = src
    .replace(/\\(?:left|right|displaystyle|textstyle|quad|qquad)(?![A-Za-z])|\\[,;:! ]/g, " ")
    .replace(/\\(?:dfrac|tfrac)/g, "\\frac").replace(/\\leq?(?![a-z])/g, "\\le").replace(/\\geq?(?![a-z])/g, "\\ge").replace(/\\neq(?![a-z])/g, "\\ne")
    .replace(/\\mathrm\{d\}/g, "d").replace(/\\(?:text|mathrm|operatorname)\{([^{}]*)\}/g, "$1").replace(/\\cdot/g, "\\times");
  const out: Tok[] = [];
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    const num = /^\d+(?:\.\d+)?/.exec(s.slice(i));
    if (num) { out.push({ t: "num", v: num[0] }); i += num[0].length; continue; }
    if (c === "\\") { const m = /^\\([A-Za-z]+)/.exec(s.slice(i)); if (!m) throw new Unsupported(); out.push({ t: "cmd", v: m[1] }); i += m[0].length; continue; }
    if (/[A-Za-z]/.test(c)) { out.push({ t: "var", v: c }); i++; continue; }
    if ("+-=<>(){}^_![]".includes(c)) { out.push({ t: "sym", v: c }); i++; continue; }
    throw new Unsupported();
  }
  return out;
}

interface W { w: string; simple: boolean }
const wc = (w: string) => w.split(/\s+/).length;

class Reader {
  private i = 0;
  constructor(private toks: Tok[]) {}
  private peek(o = 0) { return this.toks[this.i + o]; }
  private isSym(v: string, o = 0) { const t = this.peek(o); return !!t && t.t === "sym" && t.v === v; }
  private isCmd(v: string, o = 0) { const t = this.peek(o); return !!t && t.t === "cmd" && t.v === v; }
  private eat(v: string) { if (!this.isSym(v)) throw new Unsupported(); this.i++; }
  done() { return this.i >= this.toks.length; }

  relation(): string {
    const parts: string[] = [this.sum(true).w];
    for (;;) {
      const t = this.peek();
      let rel: string | undefined;
      if (t?.t === "sym" && (t.v === "=" || t.v === "<" || t.v === ">")) rel = REL[t.v];
      else if (t?.t === "cmd" && (t.v === "le" || t.v === "ge" || t.v === "ne")) rel = REL[t.v];
      if (!rel) break;
      this.i++;
      parts.push(rel, this.sum(true).w);
    }
    if (!this.done()) throw new Unsupported();
    let text = parts[0];
    for (let k = 1; k < parts.length; k += 2) text += `${/,/.test(text) ? "," : ""} ${parts[k]} ${parts[k + 1]}`;
    return text;
  }

  /** top = a sum at the top level of an equation, read with commas so the terms stay distinct. */
  sum(top: boolean): W {
    let neg = false;
    if (this.isSym("-")) { this.i++; neg = true; } else if (this.isSym("+")) this.i++;
    const first = this.term();
    const parts = [(neg ? "negative " : "") + first.w];
    let simple = first.simple && !neg;
    for (;;) {
      let op: string | null = null;
      if (this.isSym("+")) op = "plus"; else if (this.isSym("-")) op = "minus"; else if (this.isCmd("pm")) op = "plus or minus";
      if (!op) break;
      this.i++; simple = false;
      parts.push(`${top ? ", " : " "}${op} ${this.term().w}`);
    }
    return { w: parts.join(""), simple: simple && parts.length === 1 };
  }

  private startsFactor(): boolean {
    const t = this.peek();
    if (!t) return false;
    if (t.t === "num" || t.t === "var") return true;
    if (t.t === "sym") return t.v === "(" || t.v === "{";
    return t.v === "frac" || t.v === "sqrt" || t.v in GREEK || t.v in FUNC || t.v === "vec" || t.v === "int";
  }

  private inIntegral = 0;
  private atDifferential() { return this.inIntegral > 0 && this.peek()?.t === "var" && this.peek()!.v === "d" && this.peek(1)?.t === "var"; }

  term(): W {
    const pieces: string[] = [];
    let simple = true;
    let joiner = "";
    for (;;) {
      if (!this.startsFactor() || this.atDifferential()) break;
      const f = this.factor();
      pieces.push(joiner + f.w);
      if (!f.simple) simple = false;
      if (this.isCmd("times")) { this.i++; joiner = " multiplied by "; }
      else if (this.isCmd("div")) { this.i++; joiner = " divided by "; }
      else joiner = " multiplied by ";
    }
    if (!pieces.length) throw new Unsupported();
    const text = pieces.join("");
    return { w: text, simple: simple && pieces.length === 1 };
  }

  private power(base: W): W {
    if (!this.isSym("^")) return base;
    this.i++;
    const e = this.isSym("{") ? this.group() : this.atom();
    const word = e.w === "two" ? "squared" : e.w === "three" ? "cubed" : `to the power of ${e.w}`;
    return { w: base.simple ? `${base.w} ${word}` : `${base.w}, ${word}`, simple: base.simple && wc(`${base.w} ${word}`) <= 3 };
  }

  private group(): W {
    this.eat("{");
    const w = this.sum(false);
    this.eat("}");
    return w;
  }

  factor(): W {
    let f = this.atom();
    for (;;) {
      if (this.isSym("^")) { f = this.power(f); continue; }
      if (this.isSym("_")) { this.i++; const s = this.isSym("{") ? this.group() : this.atom(); f = { w: `${f.w} sub ${s.w}`, simple: true }; continue; }
      if (this.isSym("!")) { this.i++; f = { w: `${f.w} factorial`, simple: true }; continue; }
      return f;
    }
  }

  atom(): W {
    const t = this.peek();
    if (!t) throw new Unsupported();
    this.i++;
    if (t.t === "num") return { w: numberWords(t.v), simple: true };
    if (t.t === "var") return { w: t.v, simple: true };
    if (t.t === "sym") {
      if (t.v === "(") { const w = this.sum(false); this.eat(")"); return { w: w.simple ? w.w : `the quantity ${w.w}`, simple: w.simple }; }
      if (t.v === "{") { this.i--; return this.group(); }
      throw new Unsupported();
    }
    const c = t.v;
    if (c in GREEK) return { w: GREEK[c], simple: true };
    if (c === "frac") {
      const a = this.group(), b = this.group();
      if (a.simple && b.simple && wc(a.w) + wc(b.w) <= 5) return { w: `${a.w} over ${b.w}`, simple: false };
      return { w: `the fraction with numerator ${a.w}, and denominator ${b.w}`, simple: false };
    }
    if (c === "sqrt") {
      let root = "square";
      if (this.isSym("[")) { this.i++; const n = this.atom(); this.eat("]"); root = n.w === "three" ? "cube" : `${n.w}th`; }
      const x = this.group();
      return { w: `the ${root} root of ${x.simple ? x.w : `the quantity ${x.w}`}`, simple: false };
    }
    if (c === "vec") { const x = this.group(); return { w: `vector ${x.w}`, simple: true }; }
    if (c in FUNC) {
      let name = FUNC[c];
      if (this.isSym("^")) { this.i++; const e = this.isSym("{") ? this.group() : this.atom(); name += e.w === "two" ? " squared" : e.w === "three" ? " cubed" : ` to the power of ${e.w}`; }
      const arg = this.atom();
      return { w: arg.simple ? `${name} ${arg.w}` : `${name} of ${arg.w}`, simple: false };
    }
    if (c === "int") {
      let bounds = "";
      if (this.isSym("_")) { this.i++; const lo = this.isSym("{") ? this.group() : this.atom(); let hi: W | null = null; if (this.isSym("^")) { this.i++; hi = this.isSym("{") ? this.group() : this.atom(); } bounds = hi ? ` from ${lo.w} to ${hi.w}` : ` from ${lo.w}`; }
      this.inIntegral++;
      const body = this.sum(false);
      if (!this.atDifferential()) throw new Unsupported();
      this.i++; const v = this.peek()!.v; this.i++;
      this.inIntegral--;
      return { w: `the integral${bounds} of ${body.w} with respect to ${v}`, simple: false };
    }
    throw new Unsupported();
  }
}

/** Plain-English reading of one expression, or null when it is outside what can be read reliably. */
export function speakMath(latex: string): string | null {
  try {
    const r = new Reader(tokenize(latex));
    const text = r.relation();
    if (!text) return null;
    return `${text[0].toUpperCase()}${text.slice(1)}.`;
  } catch (e) {
    if (e instanceof Unsupported) return null;
    return null;
  }
}
