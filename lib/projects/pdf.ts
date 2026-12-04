import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { resolvePalette, type ProjectSpec } from "./schema";

const hexToRgb = (h: string) => rgb(parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255);
// Standard PDF fonts only cover WinAnsi; replace anything else (e.g. ₦) so generation never throws.
const clean = (s: string) => s.replace(/₦/g, "NGN ").replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, "-").replace(/…/g, "...").replace(/[^\x09\x0A\x20-\x7E\xA0-\xFF]/g, "?");

function wrap(text: string, font: PDFFont, size: number, maxW: number): string[] {
  const lines: string[] = [];
  for (const para of clean(text).split("\n")) {
    let cur = "";
    for (const w of para.split(/\s+/)) {
      const t = cur ? `${cur} ${w}` : w;
      if (font.widthOfTextAtSize(t, size) > maxW && cur) { lines.push(cur); cur = w; } else cur = t;
    }
    lines.push(cur);
  }
  return lines;
}

export async function buildPdf(spec: ProjectSpec): Promise<Buffer> {
  const pal = resolvePalette(spec);
  const doc = await PDFDocument.create();
  doc.setTitle(spec.title);
  if (spec.author) doc.setAuthor(spec.author);
  const body = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 56;
  const primary = hexToRgb(pal.primary), accent = hexToRgb(pal.accent);

  // Cover page
  const cover = doc.addPage([W, H]);
  cover.drawRectangle({ x: 0, y: 0, width: W, height: H, color: primary });
  let cy = H - 300;
  for (const l of wrap(spec.title, bold, 32, W - 2 * M)) { cover.drawText(l, { x: M, y: cy, size: 32, font: bold, color: rgb(1, 1, 1) }); cy -= 40; }
  if (spec.subtitle) { cover.drawText(clean(spec.subtitle), { x: M, y: cy - 8, size: 16, font: body, color: accent }); }
  cover.drawText(clean([spec.author, spec.institution].filter(Boolean).join("  |  ")), { x: M, y: 120, size: 12, font: body, color: rgb(1, 1, 1) });

  let page: PDFPage = doc.addPage([W, H]);
  let y = H - M;
  const ensure = (h: number) => { if (y - h < M + 20) { page = doc.addPage([W, H]); y = H - M; } };
  const para = (text: string, size = 11, f = body, indent = 0, color = rgb(0.07, 0.09, 0.15)) => {
    for (const l of wrap(text, f, size, W - 2 * M - indent)) { ensure(size + 4); page.drawText(l, { x: M + indent, y: y - size, size, font: f, color }); y -= size + 4; }
  };

  for (const sec of spec.sections) {
    ensure(50);
    y -= 10;
    page.drawText(clean(sec.heading), { x: M, y: y - 18, size: 18, font: bold, color: primary });
    y -= 24;
    page.drawLine({ start: { x: M, y: y - 2 }, end: { x: M + 60, y: y - 2 }, thickness: 2, color: accent });
    y -= 12;
    if (sec.body) { para(sec.body); y -= 6; }
    for (const b of sec.bullets ?? []) para(`•  ${b}`, 11, body, 10);
    if (sec.table) {
      y -= 6;
      const cols = sec.table.headers.length, cw = (W - 2 * M) / cols;
      const row = (cells: string[], f: PDFFont, shade?: boolean) => {
        const lines = cells.map((c) => wrap(c, f, 9, cw - 8));
        const h = Math.max(...lines.map((l) => l.length)) * 12 + 6;
        ensure(h);
        if (shade) page.drawRectangle({ x: M, y: y - h, width: W - 2 * M, height: h, color: primary });
        cells.forEach((_, i) => lines[i].forEach((l, j) => page.drawText(l, { x: M + i * cw + 4, y: y - 12 - j * 12, size: 9, font: f, color: shade ? rgb(1, 1, 1) : rgb(0.07, 0.09, 0.15) })));
        y -= h;
        page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.4, color: rgb(0.8, 0.82, 0.85) });
      };
      row(sec.table.headers, bold, true);
      for (const r of sec.table.rows) row(r.concat(Array(Math.max(0, cols - r.length)).fill("")).slice(0, cols), body);
      y -= 6;
    }
    if (sec.chart) {
      // Charts are tabulated in PDFs (native charts are rendered in the PPTX export).
      para(`${sec.chart.title ?? "Chart data"} (${sec.chart.type})`, 11, bold);
      sec.chart.labels.forEach((l, i) => para(`${l}: ${sec.chart!.series.map((s) => `${s.name}=${s.values[i] ?? "-"}`).join(", ")}`, 10, body, 10));
    }
  }
  if (spec.references.length) {
    ensure(50); y -= 10;
    page.drawText("References", { x: M, y: y - 18, size: 18, font: bold, color: primary }); y -= 28;
    spec.references.forEach((r, i) => para(`[${i + 1}] ${r}`, 10, body, 0));
  }
  doc.getPages().slice(1).forEach((p, i) => {
    p.drawText(`${clean(spec.branding.tagline ?? spec.title).slice(0, 70)}`, { x: M, y: 28, size: 8, font: body, color: rgb(0.45, 0.48, 0.52) });
    p.drawText(String(i + 1), { x: W - M - 10, y: 28, size: 8, font: body, color: rgb(0.45, 0.48, 0.52) });
  });
  return Buffer.from(await doc.save());
}
