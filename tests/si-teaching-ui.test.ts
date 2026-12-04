import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parabolaDiagram } from "@/lib/si/teaching/visuals";
import { sanitizeBlocks, type ChatMessage } from "@/lib/si/blocks";

// The real components import KaTeX's CSS, which plain Node cannot parse: ignore stylesheets so the actual components can be rendered.
(require as unknown as { extensions: Record<string, () => void> }).extensions[".css"] = () => undefined;
type Comp = typeof import("@/app/si/MessageView");
const load = async () => ({ MessageView: (await import("@/app/si/MessageView")).default as Comp["default"], LearningPanel: (await import("@/app/si/LearningPanel")).default });

const diagram = parabolaDiagram(2, 5, -3)!;
const msg = (blocks: unknown): ChatMessage => ({ id: "m1", role: "assistant", content: "A quadratic equation has an $x^2$ term.\n\n**Your turn:** In 3x² + 7x + 4 = 0, what is the value of b?", createdAt: new Date().toISOString(), blocks: sanitizeBlocks(blocks) });
const blocks = { choices: ["A", "B", "C", "D"], diagram, lessonInfo: { topic: "Quadratic equations", subject: "mathematics", level: "beginner", answered: 2, correct: 1, awaitingAnswer: true } };

test("UI: the newest tutor message shows tap-to-answer buttons, the graph (as an <img>, never inline SVG) and the lesson line", async () => {
  const { MessageView } = await load();
  const html = renderToStaticMarkup(createElement(MessageView, { m: msg(blocks), canChoose: true, onChoose: () => {} }));
  for (const l of ["A", "B", "C", "D"]) assert.match(html, new RegExp(`<button[^>]*>${l}</button>`));
  assert.match(html, /aria-label="Choose your answer"/);
  assert.match(html, /<img[^>]+src="data:image\/svg\+xml;utf8,%3Csvg/); assert.match(html, /alt="Graph of y = 2x² \+ 5x - 3/);
  assert.doesNotMatch(html, /<polyline|<script|onload=/i, "the graph is only ever an <img>, so nothing in it can execute");
  assert.match(html, /Lesson: Quadratic equations · beginner · 1\/2 correct/);
  assert.match(html, /katex/, "the explanation's maths still renders");
});
test("UI: older tutor messages and busy states show no answer buttons (you cannot answer a question that has moved on)", async () => {
  const { MessageView } = await load();
  assert.doesNotMatch(renderToStaticMarkup(createElement(MessageView, { m: msg(blocks), canChoose: false, onChoose: () => {} })), /Choose your answer/);
  assert.doesNotMatch(renderToStaticMarkup(createElement(MessageView, { m: msg({ ...blocks, choices: undefined }), canChoose: true, onChoose: () => {} })), /Choose your answer/);
});
test("UI: a tampered diagram or choice list from storage is dropped rather than rendered", async () => {
  const { MessageView } = await load();
  const html = renderToStaticMarkup(createElement(MessageView, { m: msg({ choices: ["A", "<img src=x onerror=alert(1)>"], diagram: { alt: "x", svg: "<svg><script>alert(1)</script></svg>" } }), canChoose: true, onChoose: () => {} }));
  assert.doesNotMatch(html, /onerror|<script|alert\(1\)/); assert.match(html, /<button[^>]*>A<\/button>/); assert.doesNotMatch(html, /<img[^>]+data:image/);
});
test("UI: My Learning tells anonymous visitors that progress is not saved until they sign in", async () => {
  const { LearningPanel } = await load();
  const html = renderToStaticMarkup(createElement(LearningPanel, { signedIn: false, refreshKey: 0 }));
  assert.match(html, /My Learning/); assert.match(html, /only remembered after you sign in/); assert.doesNotMatch(html, /Clear my progress/);
  assert.match(renderToStaticMarkup(createElement(LearningPanel, { signedIn: true, refreshKey: 0 })), /Loading/);
});
