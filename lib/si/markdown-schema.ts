import { defaultSchema } from "rehype-sanitize";

/** Sanitiser rules for rendered Markdown. Shared by the component and its tests. */
const MATH = ["language-math", "math-inline", "math-display"];
export const markdownSchema = {
  ...defaultSchema,
  attributes: {
    ...defaultSchema.attributes,
    code: [...(defaultSchema.attributes?.code ?? []), ["className", ...MATH, /^language-./]],
    pre: [...(defaultSchema.attributes?.pre ?? []), ["className", ...MATH]],
    span: [...(defaultSchema.attributes?.span ?? []), ["className", ...MATH]],
    div: [...(defaultSchema.attributes?.div ?? []), ["className", ...MATH]],
  },
  protocols: { ...defaultSchema.protocols, href: ["http", "https", "mailto"] },
} as typeof defaultSchema;

/**
 * Normalise common model-generated maths delimiters before remark-math parses Markdown.
 * Models sometimes wrap display maths in square brackets (`[ ... ]`) instead of the
 * required `$$ ... $$` or `\\[ ... \\]`. Square brackets are NOT LaTeX delimiters,
 * so without this repair students see raw commands such as `\\text{profit}`.
 * Only convert a whole line that clearly contains a LaTeX maths expression; ordinary
 * Markdown links and bracketed prose are left untouched.
 */
export function normalizeMath(src: string): string {
  return src
    // Correct LaTeX display delimiters, even when the model puts them on one line.
    .replace(/^[ \t]*\\\[([\s\S]*?)\\\][ \t]*$/gm, (_m, expr: string) => `$$\n${expr.trim()}\n$$`)
    // A whole line consisting of [ ... ] is a frequent malformed display-math format.
    .replace(/^[ \t]*\[([^\n]+)\][ \t]*$/gm, (line, expr: string) => {
      const looksLikeLatexMath = /\\(?:text|frac|sqrt|times|cdot|pi|left|right|begin|mathrm|operatorname)\b|(?:\^|_)[{A-Za-z0-9]|=/.test(expr);
      return looksLikeLatexMath ? `$$\n${expr.trim()}\n$$` : line;
    })
    // Models also put $$...$$ on one line; force display rather than inline maths.
    .replace(/^[ \t]*\$\$(?!\$)([^\n]+?)\$\$[ \t]*$/gm, (_m, expr: string) => `$$\n${expr.trim()}\n$$`);
}
