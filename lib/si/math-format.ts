import katex from "katex";

/**
 * Turns whatever maths a model (or GeoNaija's own deterministic teaching text) produced into Markdown that
 * remark-math + KaTeX can always render:
 *   1. Recognises $…$, $$…$$, \(…\) and \[…\] (never inside code), and rewrites them to $…$ / $$…$$.
 *   2. Converts bare programming-style notation outside any delimiter (x^2, sqrt(25), a/b, 2x² − 5x − 3, \frac{1}{2})
 *      into LaTeX, so a student never sees raw symbols.
 *   3. Validates every expression with KaTeX. A broken one is repaired; if it cannot be, it is shown as readable plain
 *      text instead of raw LaTeX, and it never affects the rest of the answer.
 *   4. Is safe for half-finished (streaming) text: an unfinished equation is held back until its closing delimiter arrives.
 * Pure string functions: no React, no DOM.
 */

export interface MathSeg { kind: "text" | "code" | "inline" | "display"; value: string; open?: boolean }

const KATEX_OPTS: katex.KatexOptions = { throwOnError: true, strict: "ignore", trust: false, maxSize: 30, maxExpand: 1000 };

// ---------------------------------------------------------------------------------------------------------------------
// 1. Segmenting
// ---------------------------------------------------------------------------------------------------------------------

function findClose(src: string, from: number, close: string): number {
  for (let j = from; j <= src.length - close.length; j++) {
    if (src[j] === "\\" && close[0] !== "\\") { j++; continue; }       // an escaped \$ never closes
    if (src.startsWith(close, j)) return j;
  }
  return -1;
}

/** Splits Markdown into text, code (left alone) and maths. Unfinished maths at the very end is flagged `open`. */
export function splitSegments(src: string, streaming = false): MathSeg[] {
  const out: MathSeg[] = [];
  let buf = "";
  const flush = () => { if (buf) { out.push({ kind: "text", value: buf }); buf = ""; } };
  const n = src.length;
  let i = 0;
  while (i < n) {
    const ch = src[i];
    // fenced code block
    if ((i === 0 || src[i - 1] === "\n") && (ch === "`" || ch === "~" || ch === " " || ch === "\t")) {
      const open = /^[ \t]{0,3}(`{3,}|~{3,})[^\n]*(?:\n|$)/.exec(src.slice(i, i + 300));
      if (open) {
        const fence = open[1];
        const rest = i + open[0].length;
        const closeRe = new RegExp(`(?:^|\\n)[ \\t]{0,3}${fence[0] === "`" ? "`" : "~"}{${fence.length},}[ \\t]*(?:\\n|$)`);
        const m = closeRe.exec(src.slice(rest));
        const end = m ? rest + m.index + m[0].length : n;
        flush(); out.push({ kind: "code", value: src.slice(i, end) }); i = end; continue;
      }
    }
    // inline code
    if (ch === "`") {
      let k = 0; while (src[i + k] === "`") k++;
      const ticks = "`".repeat(k);
      let j = i + k, found = -1;
      while ((j = src.indexOf(ticks, j)) !== -1) { if (src[j + k] !== "`" && src[j - 1] !== "`") { found = j; break; } j += 1; }
      if (found !== -1) { flush(); out.push({ kind: "code", value: src.slice(i, found + k) }); i = found + k; continue; }
      buf += ticks; i += k; continue;
    }
    if (ch === "\\") {
      const nx = src[i + 1];
      if (nx === "(" || nx === "[") {
        const close = nx === "(" ? "\\)" : "\\]";
        const j = findClose(src, i + 2, close);
        const kind = nx === "(" ? "inline" : "display";
        if (j === -1) {
          if (streaming) { flush(); out.push({ kind, value: src.slice(i + 2), open: true }); i = n; } else { buf += nx === "(" ? "\\(" : "\\["; i += 2; }
          continue;
        }
        const value = src.slice(i + 2, j);
        if (value.trim()) { flush(); out.push({ kind, value }); } else buf += src.slice(i, j + 2);
        i = j + 2; continue;
      }
      buf += ch + (nx ?? ""); i += 2; continue;                         // any other escape, including \$, stays as written
    }
    if (ch === "$") {
      if (src[i + 1] === "$") {
        const j = findClose(src, i + 2, "$$");
        if (j === -1) {
          if (streaming) { flush(); out.push({ kind: "display", value: src.slice(i + 2), open: true }); i = n; } else { buf += "\\$\\$"; i += 2; }
          continue;
        }
        const value = src.slice(i + 2, j);
        if (value.trim()) { flush(); out.push({ kind: "display", value }); } else buf += "\\$\\$";
        i = j + 2; continue;
      }
      // single $: opening must touch a non-space, closing must touch a non-space and not be followed by a digit ("$5 and $10" is money)
      const nx = src[i + 1];
      if (nx !== undefined && !/\s/.test(nx)) {
        let close = -1, reachedEnd = true;
        for (let j = i + 1; j < n; j++) {
          if (src[j] === "\\") { j++; continue; }
          if (src[j] === "\n" && src[j + 1] === "\n") { reachedEnd = false; break; }
          if (src[j] === "$" && src[j + 1] !== "$" && !/\s/.test(src[j - 1] ?? " ") && !/\d/.test(src[j + 1] ?? "")) { close = j; reachedEnd = false; break; }
        }
        if (close !== -1) { flush(); out.push({ kind: "inline", value: src.slice(i + 1, close) }); i = close + 1; continue; }
        if (reachedEnd && streaming) { flush(); out.push({ kind: "inline", value: src.slice(i + 1), open: true }); i = n; continue; }
      }
      buf += "\\$"; i += 1; continue;                                   // a lone dollar sign is a currency symbol, not maths
    }
    buf += ch; i += 1;
  }
  flush();
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// 2. Notation → LaTeX
// ---------------------------------------------------------------------------------------------------------------------

const FUNCS = "arcsin|arccos|arctan|sinh|cosh|tanh|sin|cos|tan|cot|sec|csc|log|ln|lim|exp|det";
const GREEK: Record<string, string> = { α: "\\alpha", β: "\\beta", γ: "\\gamma", δ: "\\delta", ε: "\\epsilon", θ: "\\theta", λ: "\\lambda", μ: "\\mu", σ: "\\sigma", φ: "\\phi", ω: "\\omega", π: "\\pi", Δ: "\\Delta", Σ: "\\Sigma", Ω: "\\Omega" };
const SYMBOLS: Record<string, string> = { "−": "-", "–": "-", "×": "\\times ", "÷": "\\div ", "·": "\\cdot ", "⋅": "\\cdot ", "≤": "\\le ", "≥": "\\ge ", "≠": "\\ne ", "≈": "\\approx ", "±": "\\pm ", "∞": "\\infty ", "→": "\\to ", "∑": "\\sum ", "∫": "\\int ", "²": "^{2}", "³": "^{3}", "°": "^{\\circ}" };

function matchParen(s: string, open: number): number {
  let depth = 0;
  for (let j = open; j < s.length; j++) { if (s[j] === "(") depth++; else if (s[j] === ")" && --depth === 0) return j; }
  return -1;
}
function matchBrace(s: string, open: number): number {
  let depth = 0;
  for (let j = open; j < s.length; j++) { if (s[j] === "{") depth++; else if (s[j] === "}" && --depth === 0) return j; }
  return -1;
}
function matchBraceBack(s: string, close: number): number {
  let depth = 0;
  for (let j = close; j >= 0; j--) { if (s[j] === "}") depth++; else if (s[j] === "{" && --depth === 0) return j; }
  return -1;
}
function matchParenBack(s: string, close: number): number {
  let depth = 0;
  for (let j = close; j >= 0; j--) { if (s[j] === ")") depth++; else if (s[j] === "(" && --depth === 0) return j; }
  return -1;
}

/** √(…), √25, √x and sqrt(…) → \sqrt{…}. */
function replaceRadicals(s: string): string {
  let out = "", i = 0;
  while (i < s.length) {
    const isSq = s[i] === "√";
    const isWord = !isSq && s.startsWith("sqrt(", i) && !/[A-Za-z\\]/.test(s[i - 1] ?? "");
    if (!isSq && !isWord) { out += s[i++]; continue; }
    let j = i + (isSq ? 1 : 4);
    while (s[j] === " " && isSq) j++;
    if (s[j] === "(") {
      const e = matchParen(s, j);
      if (e !== -1) { out += `\\sqrt{${replaceRadicals(s.slice(j + 1, e))}}`; i = e + 1; continue; }
    }
    const m = /^(?:\d+(?:\.\d+)?|[A-Za-z]|\\[A-Za-z]+)/.exec(s.slice(j));
    if (m) { out += `\\sqrt{${m[0]}}`; i = j + m[0].length; continue; }
    out += s[i++];
  }
  return out;
}

const PROTECT = /\\(?:text|mathrm|operatorname|textbf|mathbf|mathit)\{[^{}]*\}/g;

/** Unicode maths characters, plain radicals and bare function names → LaTeX. Safe to run on text that is already LaTeX. */
export function unicodeToLatex(input: string): string {
  const saved: string[] = [];
  let s = input.replace(PROTECT, (m) => `\u0000${saved.push(m) - 1}\u0000`);
  s = replaceRadicals(s);
  s = s.replace(/[−–×÷·⋅≤≥≠≈±∞→∑∫²³°]/g, (c) => SYMBOLS[c] ?? c);
  s = s.replace(/[αβγδελμσφωπΔΣΩθ]/g, (c) => `${GREEK[c]} `);
  s = s.replace(/<=/g, "\\le ").replace(/>=/g, "\\ge ").replace(/!=/g, "\\ne ").replace(/\+-/g, "\\pm ").replace(/->/g, "\\to ");
  s = s.replace(new RegExp(`(?<![\\\\A-Za-z])(${FUNCS})(?![A-Za-z])`, "g"), "\\$1");
  return s.replace(/\u0000(\d+)\u0000/g, (_m, k: string) => saved[Number(k)]);
}

function caretBrace(s: string): string {
  let out = s.replace(/\^(-?\d+(?:\.\d+)?|[A-Za-z])/g, "^{$1}");
  for (let i = out.indexOf("^("); i !== -1; i = out.indexOf("^(", i + 1)) {
    const e = matchParen(out, i + 1);
    if (e !== -1) out = `${out.slice(0, i)}^{${out.slice(i + 2, e)}}${out.slice(e + 1)}`;
  }
  return out;
}

/** Start index of the atom that ends at `end` (inclusive), or -1. */
function atomBack(s: string, end: number): number {
  const c = s[end];
  if (c === ")") return matchParenBack(s, end);
  if (c === "}") {
    const o = matchBraceBack(s, end);
    if (o === -1) return -1;
    if (s[o - 1] === "^") return atomBack(s, o - 2);
    if (s[o - 1] === "}") return atomBack(s, o - 1) === -1 ? -1 : atomBack(s, o - 1);
    const cmd = /\\[A-Za-z]+$/.exec(s.slice(0, o));
    return cmd ? cmd.index : o;
  }
  if (c !== undefined && /[A-Za-z0-9.]/.test(c)) {
    let j = end;
    while (j >= 0 && /[A-Za-z0-9.]/.test(s[j])) j--;
    return s[j] === "\\" ? j : j + 1;
  }
  return -1;
}
/** End index (exclusive) of the atom that starts at `start`, or -1. */
function atomFwd(s: string, start: number): number {
  const c = s[start];
  if (c === "(") { const e = matchParen(s, start); return e === -1 ? -1 : e + 1; }
  if (c === "{") { const e = matchBrace(s, start); return e === -1 ? -1 : e + 1; }
  if (c === "\\") {
    const m = /^\\[A-Za-z]+/.exec(s.slice(start)); if (!m) return -1;
    let j = start + m[0].length;
    while (s[j] === "{") { const e = matchBrace(s, j); if (e === -1) break; j = e + 1; }
    return j;
  }
  const m = /^[A-Za-z0-9.]+/.exec(s.slice(start));
  if (!m) return -1;
  let j = start + m[0].length;
  if (s[j] === "^" && s[j + 1] === "{") { const e = matchBrace(s, j + 1); if (e !== -1) j = e + 1; }
  return j;
}
const unparen = (t: string) => (t.startsWith("(") && t.endsWith(")") && matchParen(t, 0) === t.length - 1 ? t.slice(1, -1) : t);

/** a/b, 1/2, x^3/3, (a+b)/(c+d) → \frac{a}{b}. Slashes inside braces (exponents) are left alone. */
function fracify(input: string): string {
  let s = input;
  for (let p = 0, guard = 0; p < s.length && guard < 50; p++) {
    if (s[p] !== "/") continue;
    let depth = 0; for (let k = 0; k < p; k++) { if (s[k] === "{") depth++; else if (s[k] === "}") depth--; }
    if (depth !== 0) continue;
    let le = p - 1; while (le >= 0 && s[le] === " ") le--;
    let rs = p + 1; while (s[rs] === " ") rs++;
    const ls = le >= 0 ? atomBack(s, le) : -1;
    const re = ls === -1 ? -1 : atomFwd(s, rs);
    if (ls === -1 || re === -1) continue;
    const frac = `\\frac{${unparen(s.slice(ls, le + 1))}}{${unparen(s.slice(rs, re))}}`;
    s = s.slice(0, ls) + frac + s.slice(re);
    p = ls + frac.length - 1; guard++;
  }
  return s;
}

function tryRender(expr: string, display: boolean): boolean {
  try { katex.renderToString(expr, { ...KATEX_OPTS, displayMode: display }); return true; } catch { return false; }
}

/** A bare run such as `2x^2 - 5x - 3 = 0` or `x = (-b ± √(b² − 4ac))/2a` → LaTeX. Returns null if KaTeX cannot render the result. */
export function notationToLatex(run: string): string | null {
  let s = unicodeToLatex(run);
  s = caretBrace(s);
  s = fracify(s);
  s = s.replace(/\*/g, "\\times ").replace(/(\\int\b[^=]*?)\s+d([a-z])\b/, "$1\\,d$2").replace(/\s{2,}/g, " ").trim();
  return tryRender(s, false) ? s : null;
}

// ---------------------------------------------------------------------------------------------------------------------
// 2b. Finding bare maths inside prose
// ---------------------------------------------------------------------------------------------------------------------

const OPS = new Set(["+", "=", "<", ">", "×", "÷", "*", "−", "-", "–", "/", "≤", "≥", "≠", "±", "→"]);
const RELS = new Set(["=", "<", ">", "≤", "≥", "≠"]);
const CORE_CHARS = /^[0-9A-Za-z()[\]{}.,+\-−–×÷*/^=<>≤≥≠±²³√π∑∫∞θ\\]+$/;
const UNIT_OR_ORDINAL = /^\d+(?:st|nd|rd|th|km|cm|mm|kg|mg|ml|hrs?|min|mins|am|pm|sec|yr|yrs|kobo)$/i;
const NOT_FRACTION = new Set(["24/7", "9/11", "w/o", "c/o", "n/a", "b/w", "i/o", "a/c", "h/w", "s/w", "r/w", "n/s", "e/w"]);

interface Tok { text: string; lead: string; core: string; trail: string; kind: "none" | "op" | "operand"; strong: boolean; single: boolean; hasDigit: boolean }

function classify(raw: string): Tok {
  const none: Tok = { text: raw, lead: "", core: raw, trail: "", kind: "none", strong: false, single: false, hasDigit: false };
  if (OPS.has(raw)) return { ...none, kind: "op" };
  const lead = /^[*_~]+/.exec(raw)?.[0] ?? "";
  const afterLead = raw.slice(lead.length);
  const trail = /[.,;:!?*_~]+$/.exec(afterLead)?.[0] ?? "";
  const core = afterLead.slice(0, afterLead.length - trail.length);
  const t: Tok = { text: raw, lead, core, trail, kind: "none", strong: false, single: false, hasDigit: false };
  if (!core || !CORE_CHARS.test(core) || !/[0-9A-Za-z]/.test(core)) return t;
  if (/[A-Z][a-z]|[A-Z]{2,}|[A-Z]\d|:\/\//.test(core) || UNIT_OR_ORDINAL.test(core)) return t;
  if (/^d[xyzt]$/.test(core)) return { ...t, kind: "operand" };            // the dx of an integral
  const stripped = core.replace(new RegExp(`(?:${FUNCS}|sqrt)`, "g"), "").replace(/\\[A-Za-z]+/g, "");
  const runs = stripped.match(/[A-Za-z]+/g) ?? [];
  const hasDigit = /\d/.test(core);
  const hasCaret = /[\^²³√]/.test(core);
  if (runs.some((r) => r.length > 3 || (r.length > 1 && !hasDigit && !hasCaret && !/[()]/.test(core)))) return t;
  const single = /^[A-Za-z]$/.test(core);
  const slash = /^(?:\d+\/\d+|[a-z]\/[a-z]|[A-Za-z0-9)}]+\/[A-Za-z0-9(]+)$/.test(core) && !NOT_FRACTION.has(core.toLowerCase()) && !/^(\d+)\/\1$/.test(core);
  const strong =
    /[²³√π∑∫≤≥≠±∞θ]/.test(core) || /[0-9A-Za-z)}]\^[A-Za-z0-9({\-]/.test(core) || /sqrt\(|\\[A-Za-z]+/.test(core) ||
    new RegExp(`^(?:${FUNCS})[(\\^²³A-Za-zθπ]`).test(core) || (/^[+\-−–]?\d+[a-z]{1,3}$/.test(core) && !/\d[mgslhkbd]$/.test(core)) || slash;
  return { ...t, kind: "operand", strong, single, hasDigit };
}

const balanced = (s: string) => { let d = 0; for (const c of s) { if (c === "(") d++; else if (c === ")" && --d < 0) return false; } return d === 0; };

function autoLine(line: string): string {
  const prefix = /^\s*(?:>\s*)*(?:(?:[-*+]|\d{1,3}[.)])\s+|#{1,6}\s+)?/.exec(line)?.[0] ?? "";
  const body = line.slice(prefix.length);
  if (!/[\^²³√π∑∫≤≥≠±=<>/*+\\]|\d[a-z]|sqrt|\b(?:sin|cos|tan|log|ln|dx)\b/.test(body)) return line;   // cheap exit: nothing mathy here
  const pieces = body.split(/(\s+)/);
  const words: string[] = [], gaps: string[] = [];
  for (let i = 0; i < pieces.length; i += 2) { words.push(pieces[i]); gaps.push(pieces[i + 1] ?? ""); }
  const toks = words.map(classify);
  const verbatim = (from: number, to: number) => { let r = ""; for (let k = from; k <= to; k++) r += words[k] + gaps[k]; return r; };

  const renderGroup = (i: number, j: number): string => {
    let a = i, b = j;
    while (a <= b && toks[a].kind === "op") a++;
    while (b >= a && toks[b].kind === "op") b--;
    if (a > b) return verbatim(i, j);
    const core = toks.slice(a, b + 1);
    const joined = core.map((t) => (t.kind === "op" ? t.text : t.core)).join(" ");
    const strongAny = core.some((t) => t.strong);
    const rels = core.filter((t) => t.kind === "op" && RELS.has(t.text)).length;
    const arith = core.filter((t) => t.kind === "op" && ["+", "×", "÷", "*", "−"].includes(t.text)).length;
    const simple = core.every((t) => t.kind === "op" || t.single || t.strong || /^[+\-−–]?\d+(?:[.,]\d+)*$/.test(t.core));
    const digits = core.some((t) => t.hasDigit);
    const hasVar = core.some((t) => t.single && /[a-z]/.test(t.core));
    const wrap = balanced(joined) && (strongAny || (rels > 0 && core.length >= 3 && (digits || hasVar) && simple) || (arith > 0 && core.length >= 3 && digits && simple));
    const latex = wrap ? notationToLatex(joined) : null;
    if (!latex) return verbatim(i, j);
    return `${verbatim(i, a - 1)}${toks[a].lead}$${latex}$${toks[b].trail}${gaps[b]}${b < j ? verbatim(b + 1, j) : ""}`;
  };

  let out = "";
  for (let i = 0; i < toks.length;) {
    if (toks[i].kind === "none") { out += words[i] + gaps[i]; i++; continue; }
    let j = i;
    for (;;) {
      if (toks[j].trail) break;                                   // sentence punctuation or closing emphasis ends the run
      const n = toks[j + 1];
      if (!n || n.kind === "none" || n.lead) break;                // an opening ** or _ starts a new run
      if (toks[j].kind === "operand" && n.kind === "operand" && (toks[j].single || n.single)) break;   // "a 2x²": a lone letter beside an operand is prose
      j++;
    }
    out += renderGroup(i, j);
    i = j + 1;
  }
  return prefix + out;
}

/** Converts bare maths in a stretch of ordinary Markdown text (never touches code or existing $…$). */
export function autoMathText(text: string): string {
  return text.split("\n").map(autoLine).join("\n");
}

// ---------------------------------------------------------------------------------------------------------------------
// 3. Validation and repair
// ---------------------------------------------------------------------------------------------------------------------

function balanceBraces(s: string): string {
  let depth = 0, out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === "\\") { out += c + (s[i + 1] ?? ""); i++; continue; }
    if (c === "{") depth++;
    if (c === "}") { if (depth === 0) continue; depth--; }
    out += c;
  }
  return out + "}".repeat(depth);
}

/** \begin{pmatrix} … with no \end → add the missing \end. */
function closeEnvironments(s: string): string {
  const stack: string[] = [];
  for (const m of s.matchAll(/\\(begin|end)\{([A-Za-z*]+)\}/g)) { if (m[1] === "begin") stack.push(m[2]); else if (stack[stack.length - 1] === m[2]) stack.pop(); }
  return s + stack.reverse().map((e) => `\\end{${e}}`).join("");
}

const PLAIN_CMDS: Record<string, string> = { times: "×", div: "÷", cdot: "·", le: "≤", leq: "≤", ge: "≥", geq: "≥", ne: "≠", neq: "≠", pm: "±", pi: "π", theta: "θ", alpha: "α", beta: "β", gamma: "γ", delta: "δ", infty: "∞", sum: "∑", int: "∫", approx: "≈", to: "→", sqrt: "√", circ: "°" };

/** Last resort: LaTeX → readable text with no backslashes, so a student never sees raw code. */
export function latexToPlain(expr: string): string {
  let s = expr.replace(/\\(?:begin|end)\{[A-Za-z*]+\}/g, " ").replace(/\\\\/g, " ; ").replace(/&/g, " ");
  for (let k = 0; k < 4; k++) s = s.replace(/\\d?frac\s*\{([^{}]*)\}\s*\{([^{}]*)\}/g, "($1)/($2)").replace(/\\sqrt\s*\{([^{}]*)\}/g, "√($1)");
  s = s.replace(/\^\{([^{}]*)\}/g, (_m, p: string) => (p === "2" ? "²" : p === "3" ? "³" : `^${p}`)).replace(/\^([0-9A-Za-z])/g, (_m, p: string) => (p === "2" ? "²" : p === "3" ? "³" : `^${p}`));
  s = s.replace(/_\{([^{}]*)\}/g, "_$1").replace(/\\([A-Za-z]+)/g, (_m, c: string) => PLAIN_CMDS[c] ?? (new RegExp(`^(?:${FUNCS})$`).test(c) ? c : "")).replace(/\\[,;:! ]/g, " ").replace(/[{}]/g, "").replace(/\\/g, "").replace(/\s+/g, " ").trim();
  return s.replace(/([\\`*_[\]<>$#|])/g, "\\$1");
}

export type FixedMath = { ok: true; expr: string } | { ok: false; plain: string };

/** KaTeX shows disallowed commands (links, images, raw HTML hooks) as visible source text; keep only their visible content. */
const stripUntrusted = (s: string) => s
  .replace(/\\href\s*\{[^{}]*\}\s*\{([^{}]*)\}/g, "$1").replace(/\\url\s*\{([^{}]*)\}/g, "$1")
  .replace(/\\html(?:Class|Id|Style|Data)\s*\{[^{}]*\}\s*\{([^{}]*)\}/g, "$1").replace(/\\(?:includegraphics|input|include|write|def|newcommand|renewcommand|let)\b(?:\[[^\]]*\])?(?:\{[^{}]*\})*/g, "");

const unsupportedCmd = (s: string) => stripUntrusted(s).replace(/\\(?:label|tag|nonumber|notag|qquad)\b(?:\{[^{}]*\})?/g, "").replace(/\\(?:textbf|textit|emph|boldsymbol)\b/g, "\\mathbf");

/** Returns an expression KaTeX can render, a repaired one, or readable plain text. Never throws. */
export function fixMath(expr: string, display: boolean): FixedMath {
  try {
    const base = unsupportedCmd(unicodeToLatex(expr.replace(/\r/g, "").trim()).replace(/\n{2,}/g, "\n"));
    const attempts = [base, closeEnvironments(balanceBraces(base)), balanceBraces(base), balanceBraces(base).replace(/\\(?:left|right)\s*(?=[^\s(\[{|.\\])/g, ""), base.replace(/\\left|\\right/g, ""), base.replace(/%/g, "\\%")];
    const emptyGroup = /\{\s*\}/;
    for (const a of attempts) if (a && !(emptyGroup.test(a) && !emptyGroup.test(base)) && tryRender(a, display)) return { ok: true, expr: a };
  } catch { /* fall through to plain text */ }
  return { ok: false, plain: latexToPlain(expr) };
}

// ---------------------------------------------------------------------------------------------------------------------
// 4. Putting it together
// ---------------------------------------------------------------------------------------------------------------------

const lastLine = (s: string) => s.slice(s.lastIndexOf("\n") + 1);

/**
 * Prepares model output for remark-math. `streaming: true` holds back an equation whose closing delimiter has not arrived
 * yet (so half an equation never flashes on screen); with the default, an unclosed delimiter is shown as ordinary text.
 */
export function prepareMath(src: string, opts: { streaming?: boolean } = {}): string {
  if (!src) return "";
  const segs = splitSegments(src, !!opts.streaming);
  let out = "";
  let swallowLead = false;
  for (let k = 0; k < segs.length; k++) {
    const s = segs[k];
    if (s.kind === "code") { out += s.value; continue; }
    if (s.kind === "text") {
      let v = s.value;
      if (swallowLead) { v = v.replace(/^[ \t]*\n?/, ""); swallowLead = false; }
      out += autoMathText(v); continue;
    }
    if (s.open) continue;                                                     // streaming: wait for the closing delimiter
    const display = s.kind === "display";
    const fixed = fixMath(s.value, display);
    if (!fixed.ok) { out += fixed.plain; continue; }
    const line = lastLine(out);
    const next = segs[k + 1];
    const after = next && next.kind === "text" ? next.value : next ? "x" : "";
    const standalone = display && /^[ \t]*$/.test(line) && /^[ \t]*(?:\n|$)/.test(after);
    if (standalone) {
      const indent = line;
      if (indent === "" && out && !out.endsWith("\n\n")) out += out.endsWith("\n") ? "\n" : "\n\n";
      const body = fixed.expr.split("\n").map((l) => indent + l).join("\n");
      out += `$$\n${body}\n${indent}$$`;
      if (indent === "") { out += "\n\n"; swallowLead = true; } else { out += "\n"; swallowLead = true; }
      continue;
    }
    const one = fixed.expr.replace(/\s*\n\s*/g, " ").trim();
    out += display ? `$\\displaystyle ${one}$` : `$${one}$`;
  }
  return out;
}

// Messages are re-rendered often; the same text always gives the same result.
const cache = new Map<string, string>();
export function prepareMathCached(src: string, opts: { streaming?: boolean } = {}): string {
  if (opts.streaming) return prepareMath(src, opts);
  const hit = cache.get(src);
  if (hit !== undefined) return hit;
  const v = prepareMath(src);
  if (cache.size > 300) cache.delete(cache.keys().next().value as string);
  cache.set(src, v);
  return v;
}

/** The maths expressions found in prepared Markdown (used for the symbol help and the "in words" readings). */
export function extractMath(prepared: string): { expr: string; display: boolean }[] {
  return splitSegments(prepared).filter((s) => (s.kind === "inline" || s.kind === "display") && !s.open).map((s) => ({ expr: s.value.replace(/^\\displaystyle\s*/, "").trim(), display: s.kind === "display" }));
}
