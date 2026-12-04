import { extractMath } from "./math-format";
import { speakMath } from "./math-words";

/**
 * "What does this symbol mean?" for beginners. Detects the notation in the maths of an answer and returns a short
 * plain-English meaning for each one. Shown in a collapsed panel, so symbols a student already knows never clutter the lesson.
 */
export interface SymbolHelp { id: string; symbol: string; name: string; meaning: string }

interface Entry extends SymbolHelp { test: RegExp }

const ENTRIES: Entry[] = [
  { id: "square", symbol: "x²", name: "squared", meaning: "x squared means x multiplied by itself: x × x. For example, 5² = 5 × 5 = 25.", test: /\^\{?2\}?(?![0-9])/ },
  { id: "cube", symbol: "x³", name: "cubed", meaning: "x cubed means x multiplied by itself three times: x × x × x. For example, 2³ = 2 × 2 × 2 = 8.", test: /\^\{?3\}?(?![0-9])/ },
  { id: "power", symbol: "xⁿ", name: "power (index)", meaning: "The small raised number says how many times to multiply the number by itself. For example, 2⁴ = 2 × 2 × 2 × 2 = 16.", test: /\^\{?(?:[4-9]|\d{2,}|-\d|[a-zA-Z])/ },
  { id: "sqrt", symbol: "√", name: "square root", meaning: "√25 means the square root of 25: the positive number that gives 25 when multiplied by itself. Since 5 × 5 = 25, √25 = 5.", test: /\\sqrt(?!\[)/ },
  { id: "root", symbol: "∛", name: "cube root and other roots", meaning: "A small number on the root sign shows which root. The cube root of 8 is 2, because 2 × 2 × 2 = 8.", test: /\\sqrt\[/ },
  { id: "fraction", symbol: "a/b", name: "fraction", meaning: "A fraction means the top number (numerator) divided by the bottom number (denominator). For example, 3/4 means 3 divided by 4.", test: /\\d?t?frac/ },
  { id: "ge", symbol: "≥", name: "greater than or equal to", meaning: "a ≥ b means a is bigger than b, or the same as b.", test: /\\geq?(?![a-z])/ },
  { id: "le", symbol: "≤", name: "less than or equal to", meaning: "a ≤ b means a is smaller than b, or the same as b.", test: /\\leq?(?![a-z])/ },
  { id: "gt", symbol: ">", name: "greater than", meaning: "a > b means a is bigger than b. The open side of the sign faces the bigger number.", test: /(?<![-=\\])>(?!=)/ },
  { id: "lt", symbol: "<", name: "less than", meaning: "a < b means a is smaller than b.", test: /(?<![-=\\])<(?!=)/ },
  { id: "ne", symbol: "≠", name: "not equal to", meaning: "a ≠ b means a and b are different values.", test: /\\neq?(?![a-z])/ },
  { id: "pm", symbol: "±", name: "plus or minus", meaning: "± means do the calculation twice, once with plus and once with minus, which gives two answers.", test: /\\pm/ },
  { id: "approx", symbol: "≈", name: "approximately equal", meaning: "≈ means nearly equal: the value has been rounded.", test: /\\approx/ },
  { id: "pi", symbol: "π", name: "pi", meaning: "π (pi) is the number you get by dividing any circle's circumference by its diameter. It is approximately 3.142.", test: /\\pi(?![a-z])/ },
  { id: "theta", symbol: "θ", name: "theta", meaning: "θ (theta) is a Greek letter, most often used for an angle.", test: /\\theta/ },
  { id: "trig", symbol: "sin, cos, tan", name: "trigonometric functions", meaning: "sin, cos and tan (sine, cosine, tangent) link an angle of a right-angled triangle to the lengths of its sides.", test: /\\(?:sin|cos|tan|cot|sec|csc)(?![a-z])/ },
  { id: "log", symbol: "log, ln", name: "logarithm", meaning: "log asks: what power must the base be raised to in order to get this number? For example, log₁₀ 1000 = 3 because 10³ = 1000. ln is the logarithm to base e.", test: /\\(?:log|ln)(?![a-z])/ },
  { id: "sum", symbol: "∑", name: "summation", meaning: "∑ (sigma) means add up a series of numbers. The values written below and above it show where to start and where to stop.", test: /\\sum/ },
  { id: "int", symbol: "∫", name: "integral", meaning: "∫ means integrate: find the total accumulated amount, for example the area under a curve. It is the reverse of differentiation. The dx at the end shows the variable we integrate with respect to.", test: /\\int/ },
  { id: "diff", symbol: "dy/dx", name: "derivative", meaning: "dy/dx means the rate at which y changes as x changes (the gradient or slope of a curve). Finding it is called differentiation.", test: /\\frac\{\s*d\s*[a-z]?\s*\}\{\s*d\s*[a-z]\s*\}|\\frac\{\s*dy\s*\}\{\s*dx\s*\}|\\frac\{\s*d\s*\}\{\s*dx\s*\}/ },
  { id: "lim", symbol: "lim", name: "limit", meaning: "lim means the value that an expression gets closer and closer to as the variable approaches a given number.", test: /\\lim/ },
  { id: "infty", symbol: "∞", name: "infinity", meaning: "∞ means infinity: without end. It is an idea of endlessness, not an ordinary number.", test: /\\infty/ },
  { id: "vector", symbol: "v⃗", name: "vector", meaning: "A vector is a quantity with both size and direction, such as a velocity. An arrow over the letter marks it.", test: /\\vec|\\overrightarrow/ },
  { id: "matrix", symbol: "[ ]", name: "matrix", meaning: "A matrix is a rectangular table of numbers arranged in rows and columns, written inside brackets.", test: /\\begin\{[pbvBV]?matrix\}/ },
  { id: "factorial", symbol: "n!", name: "factorial", meaning: "n! means multiply all whole numbers from n down to 1. For example, 4! = 4 × 3 × 2 × 1 = 24.", test: /[A-Za-z0-9)}]!/ },
  { id: "times", symbol: "×  ·", name: "multiplication", meaning: "× and · both mean multiply. Two letters or a number and a letter written side by side, like 2x or ab, also mean multiply: 2x is 2 × x.", test: /\\times|\\cdot/ },
  { id: "delta", symbol: "Δ", name: "delta", meaning: "Δ (delta) means change in, or the difference between two values.", test: /\\Delta/ },
];

/** Meanings for the notation used in the given maths expressions (LaTeX), in a stable order, at most `max`. */
export function symbolsIn(exprs: string[], max = 8): SymbolHelp[] {
  const joined = exprs.join("\n");
  return ENTRIES.filter((e) => e.test.test(joined)).slice(0, max).map(({ id, symbol, name, meaning }) => ({ id, symbol, name, meaning }));
}

export interface MathHelpData { symbols: SymbolHelp[]; readings: { latex: string; words: string }[] }

/** Everything the "Maths help" panel needs for one answer: symbols used, and the main equations read aloud. */
export function buildMathHelp(prepared: string): MathHelpData {
  const found = extractMath(prepared);
  const symbols = symbolsIn(found.map((f) => f.expr));
  const readings: { latex: string; words: string }[] = [];
  const seen = new Set<string>();
  const wanted = [...found.filter((f) => f.display), ...found.filter((f) => !f.display)];
  for (const f of wanted) {
    if (readings.length >= 3) break;
    const key = f.expr.replace(/\s+/g, "");
    if (seen.has(key)) continue;
    seen.add(key);
    if (!/[=<>]|\\le|\\ge|\\ne|[+\-]|\\frac|\\sqrt|\^/.test(f.expr) || f.expr.length < 3) continue;   // a lone letter or number needs no reading
    const words = speakMath(f.expr);
    if (words) readings.push({ latex: f.expr, words });
  }
  return { symbols, readings };
}
