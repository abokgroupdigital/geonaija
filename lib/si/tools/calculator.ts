/**
 * Deterministic calculator. A small recursive-descent parser — no eval, no Function.
 * Grammar: expr := term (('+'|'-') term)* ; term := power (('*'|'/'|'%') power)* ;
 *          power := unary ('^' power)? ; unary := '-' unary | primary ;
 *          primary := number | const | func '(' args ')' | '(' expr ')'
 */
const CONSTS: Record<string, number> = { pi: Math.PI, e: Math.E };
const FUNCS: Record<string, (...a: number[]) => number> = {
  sqrt: Math.sqrt, abs: Math.abs, sin: Math.sin, cos: Math.cos, tan: Math.tan,
  asin: Math.asin, acos: Math.acos, atan: Math.atan, ln: Math.log, log: Math.log10,
  exp: Math.exp, floor: Math.floor, ceil: Math.ceil, round: Math.round,
  min: Math.min, max: Math.max, pow: Math.pow,
};

export class CalcError extends Error {}

export function calculate(input: string): number {
  const s = input.replace(/×/g, "*").replace(/÷/g, "/").replace(/\s+/g, "");
  if (!s) throw new CalcError("Empty expression");
  if (s.length > 300) throw new CalcError("Expression too long");
  let i = 0;
  let depth = 0;

  const peek = () => s[i];
  const eat = (c: string) => {
    if (s[i] !== c) throw new CalcError(`Expected '${c}' at position ${i}`);
    i++;
  };

  function expr(): number {
    let v = term();
    while (peek() === "+" || peek() === "-") {
      const op = s[i++];
      const r = term();
      v = op === "+" ? v + r : v - r;
    }
    return v;
  }
  function term(): number {
    let v = power();
    while (peek() === "*" || peek() === "/" || peek() === "%") {
      const op = s[i++];
      const r = power();
      if ((op === "/" || op === "%") && r === 0) throw new CalcError("Division by zero");
      v = op === "*" ? v * r : op === "/" ? v / r : v % r;
    }
    return v;
  }
  function power(): number {
    const base = unary();
    if (peek() === "^") {
      i++;
      return Math.pow(base, power());
    }
    return base;
  }
  function unary(): number {
    if (peek() === "-") { i++; return -unary(); }
    if (peek() === "+") { i++; return unary(); }
    return primary();
  }
  function primary(): number {
    if (peek() === "(") {
      if (++depth > 50) throw new CalcError("Nesting too deep");
      i++;
      const v = expr();
      eat(")");
      depth--;
      return v;
    }
    const num = s.slice(i).match(/^\d+(\.\d+)?([eE][+-]?\d+)?/);
    if (num) { i += num[0].length; return parseFloat(num[0]); }
    const id = s.slice(i).match(/^[a-zA-Z]+/);
    if (id) {
      const name = id[0].toLowerCase();
      i += id[0].length;
      if (peek() === "(") {
        const fn = FUNCS[name];
        if (!fn) throw new CalcError(`Unknown function '${name}'`);
        i++;
        const args: number[] = [];
        if (peek() !== ")") {
          args.push(expr());
          while (peek() === ",") { i++; args.push(expr()); }
        }
        eat(")");
        return fn(...args);
      }
      if (name in CONSTS) return CONSTS[name];
      throw new CalcError(`Unknown symbol '${name}'`);
    }
    throw new CalcError(`Unexpected '${peek() ?? "end of input"}' at position ${i}`);
  }

  const result = expr();
  if (i !== s.length) throw new CalcError(`Unexpected '${s[i]}' at position ${i}`);
  if (!Number.isFinite(result)) throw new CalcError("Result is not a finite number");
  return result;
}

/** Finds arithmetic the user explicitly asked to compute, so a tool (not the LLM) does the arithmetic. */
export function extractCalculations(text: string): { expression: string; result: number }[] {
  const out: { expression: string; result: number }[] = [];
  const re = /(?:calculate|compute|evaluate|what is|what's|find)\s+([0-9(][0-9+\-*/^%().,\s×÷a-zA-Z]{1,120}?)(?:[?.!]|$|\s(?:and|then)\s)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    // The capture may include trailing prose ("12*12 for me"): trim words until it evaluates.
    const words = m[1].trim().split(/\s+/);
    for (let n = words.length; n > 0; n--) {
      const expression = words.slice(0, n).join(" ");
      if (!/[+\-*/^%×÷]/.test(expression) && !/\w\(/.test(expression)) break;
      try {
        out.push({ expression, result: calculate(expression) });
        break;
      } catch {
        /* keep trimming */
      }
    }
  }
  return out;
}
