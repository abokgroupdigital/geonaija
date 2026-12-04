import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeSanitize from "rehype-sanitize";
import rehypeKatex from "rehype-katex";
import { katexOptions, markdownSchema, normalizeMath } from "@/lib/si/markdown-schema";
import { prepareMath, splitSegments, extractMath } from "@/lib/si/math-format";
import { speakMath } from "@/lib/si/math-words";
import { buildMathHelp } from "@/lib/si/math-symbols";
import { renderQuestion } from "@/lib/si/teaching/protocol";
import { MATH_STYLE } from "@/lib/si/math-style";

// Same plugin chain as app/si/Markdown.tsx.
const render = (src: string, streaming = false) =>
  renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [[rehypeSanitize, markdownSchema], [rehypeKatex, katexOptions]], components: { img: () => null } }, normalizeMath(src, { streaming })));

/** What a student actually sees: HTML without KaTeX's hidden MathML and TeX annotation. */
const visible = (html: string) =>
  html.replace(/<span class="katex-mathml">[\s\S]*?<\/span>(?=<span class="katex-html")/g, "").replace(/<annotation[\s\S]*?<\/annotation>/g, "").replace(/<[^>]+>/g, "");

const REQUIRED: { name: string; latex: string; bare: string; words: string }[] = [
  { name: "x² + 5x + 6 = 0", latex: "x^2 + 5x + 6 = 0", bare: "x² + 5x + 6 = 0", words: "X squared, plus five multiplied by x, plus six, equals zero." },
  { name: "2x² − 5x − 3 = 0", latex: "2x^2 - 5x - 3 = 0", bare: "2x^2 - 5x - 3 = 0", words: "Two multiplied by x squared, minus five multiplied by x, minus three, equals zero." },
  { name: "√25 = 5", latex: "\\sqrt{25} = 5", bare: "sqrt(25) = 5", words: "The square root of twenty-five equals five." },
  { name: "(a + b)² = a² + 2ab + b²", latex: "(a + b)^2 = a^2 + 2ab + b^2", bare: "(a + b)² = a² + 2ab + b²", words: "The quantity a plus b, squared, equals a squared, plus two multiplied by a multiplied by b, plus b squared." },
  { name: "quadratic formula", latex: "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", bare: "x = (-b ± √(b² − 4ac))/2a", words: "X equals the fraction with numerator negative b plus or minus the square root of the quantity b squared minus four multiplied by a multiplied by c, and denominator two multiplied by a." },
  { name: "2x + 5 > 10", latex: "2x + 5 > 10", bare: "2x + 5 > 10", words: "Two multiplied by x, plus five, is greater than ten." },
  { name: "∫x² dx = x³/3 + C", latex: "\\int x^2 \\, dx = \\frac{x^3}{3} + C", bare: "∫x² dx = x³/3 + C", words: "The integral of x squared with respect to x equals x cubed over three, plus C." },
  { name: "sin²θ + cos²θ = 1", latex: "\\sin^2\\theta + \\cos^2\\theta = 1", bare: "sin²θ + cos²θ = 1", words: "Sine squared theta, plus cosine squared theta, equals one." },
];

for (const c of REQUIRED) {
  test(`maths renders: ${c.name} (LaTeX, bare notation, \\( \\) and block forms)`, () => {
    const forms = [`Solve $${c.latex}$ now.`, `Solve ${c.bare} now.`, `Solve \\(${c.latex}\\) now.`, `Solve:\n\n$$${c.latex}$$\n\nDone.`, `Solve:\n\n\\[${c.latex}\\]\n\nDone.`];
    for (const f of forms) {
      const html = render(f);
      assert.match(html, /class="katex"/, f);
      assert.doesNotMatch(html, /katex-error/, f);
      const text = visible(html);
      assert.doesNotMatch(text, /\\|\$|\^|sqrt\(|\{|\}/, `raw notation visible for: ${f} -> ${text}`);
    }
    assert.match(render(`Solve:\n\n$$${c.latex}$$\n\nDone.`), /katex-display/);
    assert.match(render(`Solve:\n\n\\[${c.latex}\\]\n\nDone.`), /katex-display/);
    assert.equal(speakMath(c.latex), c.words);
    assert.equal(speakMath(extractMath(prepareMath(c.bare))[0].expr), c.words, "bare form reads the same");
  });
}

test("the spec's own example: 2x² − 5x − 3 is read as 'Two multiplied by x squared, minus five multiplied by x, minus three.'", () => {
  assert.equal(speakMath("2x^2 - 5x - 3"), "Two multiplied by x squared, minus five multiplied by x, minus three.");
});

test("all four delimiters become KaTeX, inline or display as written", () => {
  const html = render("A $a^2$ B \\(b^2\\) C\n\n$$c^2$$\n\n\\[d^2\\]\n\nend");
  assert.equal((html.match(/class="katex"/g) ?? []).length, 4);
  assert.equal((html.match(/katex-display/g) ?? []).length, 2);
  assert.doesNotMatch(visible(html), /\$|\\\(|\\\[/);
});

test("bare notation in prose becomes real maths: powers, roots, fractions, symbols", () => {
  assert.equal(prepareMath("It is x^2 and sqrt(25) and a/b."), "It is $x^{2}$ and $\\sqrt{25}$ and $\\frac{a}{b}$.");
  assert.equal(prepareMath("Use 1/2 and 3/4."), "Use $\\frac{1}{2}$ and $\\frac{3}{4}$.");
  assert.equal(prepareMath("x ≥ 3 and y ≠ 0"), "$x \\ge 3$ and $y \\ne 0$");
  assert.equal(prepareMath("Raw \\frac{1}{2} + x^2 here"), "Raw $\\frac{1}{2} + x^{2}$ here");
  assert.match(prepareMath("a = 2, b = −5, c = −3."), /^\$a = 2\$, \$b = -5\$, \$c = -3\$\.$/);
});

test("ordinary text is left alone: dates, units, chemistry, money, phone numbers, URLs, words, code", () => {
  const keep = [
    "On 12/05/2026 we left at 24/7 pace, and/or w/o delay.", "5th floor, 10km, 5kg, 2nd place, 3D model.", "Na2CO3 + 2HCl = 2NaCl + H2O + CO2",
    "Call +234 801 234 5678 or visit https://example.com/a/b?x=1.", "Lagos - Abuja is 760 km; it costs ₦5,000.", "He is a good man.", "`x^2 = 4` and\n```\nx^2 = 4\n```",
  ];
  for (const k of keep) assert.equal(prepareMath(k), k, k);
  assert.equal(prepareMath("It costs $5 and $10 each."), "It costs \\$5 and \\$10 each.");
  assert.doesNotMatch(render("It costs $5 and $10 each."), /katex/);
});

test("maths works inside bullets, numbered steps, tables, headings and quotes", () => {
  const src = "## Solve $x^2 = 9$\n\n- first x^2 + 1 = 5\n- then $\\sqrt{16} = 4$\n\n1. Step: 2x + 1 = 7\n\n> Remember (a + b)² = a² + 2ab + b²\n\n| Expression | Value |\n|---|---|\n| x^2 | $\\frac{1}{2}$ |\n| $$y^2$$ | 3 |\n\n- item\n  $$x^2 + 1$$\n- next";
  const html = render(src);
  assert.match(html, /<h2>Solve <span class="katex">/);
  assert.match(html, /<li>first <span class="katex">/);
  assert.match(html, /<table>/);
  assert.equal((html.match(/<tr>/g) ?? []).length, 3, "table is still a table");
  assert.match(html, /<li>item[\s\S]*katex-display[\s\S]*<\/li>\s*<li>next<\/li>/, "display equation stays inside its list item");
  assert.doesNotMatch(visible(html), /\\|\$|\^|\{/);
});

test("malformed maths never breaks the answer and never shows raw LaTeX", () => {
  const html = render("Before. $\\frac{1}{$ middle $$\\begin{pmatrix} 1 \\\\ 2 $$ and $\\unknowncmd{x}$ and $\\sqrt{$ after **bold** still works.");
  assert.match(html, /Before\./); assert.match(html, /after <strong>bold<\/strong> still works\./);
  assert.doesNotMatch(html, /katex-error/);
  assert.doesNotMatch(visible(html), /\\|\$|\{|\}|begin|unknowncmd/);
});

test("streaming: an unfinished equation is held back, a finished one shows; the same text finished is identical", () => {
  assert.equal(prepareMath("Solve $$x^2 +", { streaming: true }), "Solve ");
  assert.equal(prepareMath("so $x^", { streaming: true }), "so ");
  assert.equal(prepareMath("so \\(x^2", { streaming: true }), "so ");
  assert.equal(prepareMath("so \\[x^2", { streaming: true }), "so ");
  assert.match(prepareMath("so $x^2$ and $$y", { streaming: true }), /^so \$x\^2\$ and $/);
  for (let n = 1; n <= 60; n++) { const part = "Solve $$x^2 + 5x + 6 = 0$$ then \\(a/b\\) ok.".slice(0, n); assert.doesNotThrow(() => render(part, true)); assert.doesNotMatch(visible(render(part, true)), /katex-error/); }
  const whole = "Solve $$x^2 = 4$$ done.";
  assert.equal(prepareMath(whole, { streaming: true }), prepareMath(whole));
  assert.equal(prepareMath("not finished $$x"), "not finished \\$\\$x", "a final text with an unclosed delimiter shows plain text");
});

test("segments: code is never touched, escaped dollars stay text", () => {
  const segs = splitSegments("a `$x$` b \\$5 c $y$ ```\n$z$\n```");
  assert.deepEqual(segs.filter((s) => s.kind === "inline").map((s) => s.value), ["y"]);
  assert.equal(segs.filter((s) => s.kind === "code").length, 2);
});

test("readings: unsupported notation gives null instead of a guess", () => {
  assert.equal(speakMath("\\sum_{i=1}^{n} i"), null);
  assert.equal(speakMath("\\begin{pmatrix}1&2\\\\3&4\\end{pmatrix}"), null);
  assert.equal(speakMath("\\lim_{x\\to 0} f(x)"), null);
  assert.equal(speakMath("x^{10} = 1024"), "X to the power of ten equals 1024.");
  assert.equal(speakMath("\\frac{1}{2}"), "One over two.");
  assert.equal(speakMath("x \\le -3"), "X is less than or equal to negative three.");
});

test("symbol help names the notation an answer uses, and only that", () => {
  const h = buildMathHelp(prepareMath("Solve $2x^2 - 5x - 3 \\ge 0$ using $x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$ and $\\pi$."));
  const ids = h.symbols.map((s) => s.id);
  for (const id of ["square", "ge", "pm", "sqrt", "fraction", "pi"]) assert.ok(ids.includes(id), id);
  assert.ok(!ids.includes("cube") && !ids.includes("sum") && !ids.includes("int"));
  assert.ok(h.symbols.find((s) => s.id === "square")!.meaning.includes("multiplied by itself"));
  assert.ok(h.readings.length >= 1 && h.readings.length <= 3);
  assert.deepEqual(buildMathHelp(prepareMath("Nigeria has 36 states and Abuja is the capital.")), { symbols: [], readings: [] });
  const calculus = buildMathHelp(prepareMath("$$\\int x^2 \\, dx = \\frac{x^3}{3} + C$$ and $\\sum_{i=1}^{n} i$"));
  assert.ok(calculus.symbols.some((s) => s.id === "int") && calculus.symbols.some((s) => s.id === "sum") && calculus.symbols.some((s) => s.id === "cube"));
});

test("GeoNaija's own practice questions show proper maths, not Unicode text", () => {
  const html = render(renderQuestion({ kind: "numeric", prompt: "Solve 2x² + 5x − 3 = 0. Give both roots.", answer: ["1/2", "-3"], skill: "solve" } as never));
  assert.match(html, /class="katex"/);
  assert.match(html, /Your turn/);
  assert.doesNotMatch(visible(html), /²/);
});

test("matrices, vectors, limits, summation, integration and simultaneous equations render", () => {
  const exprs = [
    "\\begin{pmatrix} 1 & 2 \\\\ 3 & 4 \\end{pmatrix}", "\\vec{v} = \\begin{pmatrix} 3 \\\\ 4 \\end{pmatrix}", "\\lim_{x \\to 0} \\frac{\\sin x}{x} = 1", "\\sum_{i=1}^{n} i = \\frac{n(n+1)}{2}",
    "\\int_0^1 x^2 \\, dx = \\frac{1}{3}", "\\frac{dy}{dx} = 2x", "\\begin{cases} x + y = 5 \\\\ x - y = 1 \\end{cases}", "\\begin{aligned} 2x + 3y &= 12 \\\\ x - y &= 1 \\end{aligned}", "x \\ge 3 \\text{ and } x \\ne 5",
  ];
  for (const e of exprs) { const html = render(`$$${e}$$`); assert.match(html, /katex-display/, e); assert.doesNotMatch(html, /katex-error/, e); assert.doesNotMatch(visible(html), /\\|\$/, e); }
});

test("safety is unchanged: hostile HTML, handlers, javascript: links and images are still neutralised next to maths", () => {
  const html = render("<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[click](javascript:alert(1))\n\n![pixel](https://evil.test/p.gif)\n\n$x^2$ and $\\href{javascript:alert(1)}{x}$ and $\\url{https://evil.test}$");
  const shown = html.replace(/<annotation[\s\S]*?<\/annotation>/g, "");
  assert.doesNotMatch(shown, /<script|onerror|<iframe|evil\.test|javascript:|<a[^>]+href="javascript/i);
  assert.doesNotMatch(visible(html), /\\href|\\url|\\/, "no raw link command shown to the student");
  assert.match(html, /class="katex"/);
});

test("the maths prompt tells the model to use LaTeX and the six-step layout", () => {
  for (const s of ["LaTeX", "Step 1: Understand the problem", "Step 6: Check the answer", "In words:", "\\sqrt{25}", "\\frac{a}{b}"]) assert.ok(MATH_STYLE.includes(s), s);
  assert.ok(!/\\\\(frac|sqrt|pi)/.test(MATH_STYLE), "single backslashes only");
});
