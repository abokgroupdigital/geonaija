import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeSanitize from "rehype-sanitize";
import rehypeKatex from "rehype-katex";
import { markdownSchema, normalizeMath } from "@/lib/si/markdown-schema";

// Same plugin chain as app/si/Markdown.tsx (the component also maps elements to styled ones; the safety properties live here).
const md = (src: string) => renderToStaticMarkup(createElement(ReactMarkdown, { remarkPlugins: [remarkGfm, remarkMath], rehypePlugins: [[rehypeSanitize, markdownSchema], rehypeKatex], components: { img: () => null } }, normalizeMath(src)));

test("Markdown: headings, bold, lists, tables, quotes and code render as HTML, not raw syntax", () => {
  const html = md("## Taraba State\n\n**Bold** and *italic*\n\n1. one\n2. two\n\n- a\n- b\n\n| Day | Cost |\n|---|---:|\n| 1 | ₦30,000 |\n\n> quote\n\n```js\nconst x = 1;\n```\n\n`inline`");
  assert.match(html, /<h2>Taraba State<\/h2>/); assert.match(html, /<strong>Bold<\/strong>/); assert.match(html, /<em>italic<\/em>/);
  assert.match(html, /<ol>/); assert.match(html, /<ul>/); assert.match(html, /<table>/); assert.match(html, /<th[^>]*>Day<\/th>/);
  assert.match(html, /<blockquote>/); assert.match(html, /<pre><code[^>]*>const x = 1;/); assert.match(html, /<code>inline<\/code>/);
  assert.doesNotMatch(html, /\*\*Bold\*\*|\|---|## Taraba/);
});
test("Markdown: mathematics renders with KaTeX (area of a circle, display and inline)", () => {
  const html = md("The area is $A = \\pi r^2$ where $r$ is the radius.\n\n$$A = \\pi \\times 5^2 = 78.54$$");
  assert.match(html, /class="katex"/); assert.match(html, /class="katex-display"/); assert.match(html, /katex-mathml/);
  assert.doesNotMatch(html, /\$A = /);
});
test("Markdown: hostile content is neutralised (scripts, handlers, javascript: links, tracking images)", () => {
  const html = md('<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[click](javascript:alert(1))\n\n![pixel](https://evil.test/p.gif)\n\n<iframe src="https://evil.test"></iframe>\n\n[ok](https://example.org)');
  assert.doesNotMatch(html, /<script|onerror|<iframe|evil\.test|javascript:/i);
  assert.match(html, /href="https:\/\/example\.org"/);
});

test("Markdown: repairs model output that wraps LaTeX in square brackets", () => {
  const raw = "[ \\text{profit}=x^{2}+5x-6 ]";
  const normalized = normalizeMath(raw);
  assert.match(normalized, /^\\$\\$\\n/);
  const html = md(raw);
  assert.match(html, /class="katex-display"/);
  assert.match(html, /profit/);
  assert.doesNotMatch(html, /\\\\text\{|\[ \\text/);
});

test("Markdown: does not convert ordinary bracketed prose into maths", () => {
  const html = md("[Read the instructions]");
  assert.doesNotMatch(html, /katex/);
  assert.match(html, /Read the instructions/);
});
