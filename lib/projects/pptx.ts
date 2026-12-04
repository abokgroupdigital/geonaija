import PptxGenJS from "pptxgenjs";
import { paginateBullets, resolvePalette, type ProjectSpec } from "./schema";

export async function buildPptx(spec: ProjectSpec): Promise<Buffer> {
  const pal = resolvePalette(spec);
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_16x9";
  pptx.title = spec.title;
  if (spec.author) pptx.author = spec.author;

  const footer = (slide: PptxGenJS.Slide, n: number) => {
    slide.addText(`${spec.branding.tagline ?? spec.title}`, { x: 0.5, y: 5.2, w: 7.5, h: 0.3, fontSize: 10, color: pal.muted, fontFace: pal.bodyFont });
    slide.addText(String(n), { x: 8.8, y: 5.2, w: 0.7, h: 0.3, fontSize: 10, color: pal.muted, align: "right", fontFace: pal.bodyFont });
  };
  const titleBar = (slide: PptxGenJS.Slide, text: string) => {
    slide.background = { color: pal.bg };
    slide.addShape("rect", { x: 0, y: 0, w: 0.25, h: 5.625, fill: { color: pal.primary } });
    slide.addText(text, { x: 0.6, y: 0.3, w: 8.8, h: 0.8, fontSize: 28, bold: true, color: pal.primary, fontFace: pal.headingFont, fit: "shrink" });
    slide.addShape("line", { x: 0.6, y: 1.12, w: 1.2, h: 0, line: { color: pal.accent, width: 3 } });
  };

  let n = 1;
  // Cover
  const cover = pptx.addSlide();
  cover.background = { color: pal.primary };
  cover.addText(spec.title, { x: 0.7, y: 1.4, w: 8.6, h: 1.4, fontSize: 38, bold: true, color: "FFFFFF", fontFace: pal.headingFont, fit: "shrink" });
  if (spec.subtitle) cover.addText(spec.subtitle, { x: 0.7, y: 2.9, w: 8.6, h: 0.6, fontSize: 18, color: pal.accent, fontFace: pal.bodyFont });
  cover.addText([spec.author, spec.institution].filter(Boolean).join("  ·  "), { x: 0.7, y: 4.3, w: 8.6, h: 0.5, fontSize: 14, color: "FFFFFF", fontFace: pal.bodyFont });

  for (const sec of spec.sections) {
    const bulletPages = sec.bullets?.length ? paginateBullets(sec.bullets) : [];
    const pageCount = Math.max(bulletPages.length, sec.body || sec.table ? 1 : 0, bulletPages.length === 0 && !sec.chart ? 1 : 0);
    for (let i = 0; i < pageCount; i++) {
      const s = pptx.addSlide();
      titleBar(s, bulletPages.length > 1 ? `${sec.heading} (${i + 1}/${bulletPages.length})` : sec.heading);
      let y = 1.35;
      if (i === 0 && sec.body) {
        s.addText(sec.body.length > 420 ? sec.body.slice(0, 417) + "…" : sec.body, { x: 0.6, y, w: 8.8, h: bulletPages.length ? 1.0 : 3.4, fontSize: 16, color: pal.text, fontFace: pal.bodyFont, valign: "top", fit: "shrink" });
        y += bulletPages.length ? 1.1 : 0;
      }
      if (bulletPages[i]) {
        s.addText(bulletPages[i].map((b) => ({ text: b, options: { bullet: true, breakLine: true } })), { x: 0.6, y, w: 8.8, h: 5.1 - y, fontSize: 18, color: pal.text, fontFace: pal.bodyFont, valign: "top", paraSpaceAfter: 6, fit: "shrink" });
      }
      if (i === 0 && sec.table) {
        const rows = [sec.table.headers.map((h) => ({ text: h, options: { bold: true, color: "FFFFFF", fill: { color: pal.primary } } })), ...sec.table.rows.slice(0, 8).map((r) => r.map((c) => ({ text: c })))];
        s.addTable(rows, { x: 0.6, y, w: 8.8, fontSize: 12, fontFace: pal.bodyFont, border: { type: "solid", color: "D1D5DB", pt: 0.5 }, color: pal.text });
      }
      footer(s, ++n);
    }
    if (sec.chart) {
      const s = pptx.addSlide();
      titleBar(s, sec.chart.title ?? sec.heading);
      const data = sec.chart.series.map((se) => ({ name: se.name, labels: sec.chart!.labels, values: se.values }));
      const type = sec.chart.type === "bar" ? pptx.ChartType.bar : sec.chart.type === "line" ? pptx.ChartType.line : pptx.ChartType.pie;
      s.addChart(type, data, { x: 0.8, y: 1.3, w: 8.4, h: 3.8, chartColors: [pal.primary, pal.accent, "6B7280", "10B981"], showLegend: sec.chart.series.length > 1 || sec.chart.type === "pie", legendPos: "b", showValue: sec.chart.type !== "line" });
      footer(s, ++n);
    }
  }

  if (spec.references.length) {
    for (const [i, refs] of paginateBullets(spec.references, 7).entries()) {
      const s = pptx.addSlide();
      titleBar(s, i === 0 ? "References" : "References (cont.)");
      s.addText(refs.map((r) => ({ text: r, options: { breakLine: true } })), { x: 0.6, y: 1.35, w: 8.8, h: 3.7, fontSize: 12, color: pal.text, fontFace: pal.bodyFont, valign: "top", paraSpaceAfter: 6, fit: "shrink" });
      footer(s, ++n);
    }
  }

  const end = pptx.addSlide();
  end.background = { color: pal.primary };
  end.addText("Questions?", { x: 0.7, y: 2.0, w: 8.6, h: 1.2, fontSize: 44, bold: true, color: "FFFFFF", fontFace: pal.headingFont, align: "center" });
  end.addText(spec.branding.tagline ?? "Thank you", { x: 0.7, y: 3.2, w: 8.6, h: 0.6, fontSize: 18, color: pal.accent, align: "center", fontFace: pal.bodyFont });

  const out = await pptx.write({ outputType: "nodebuffer" });
  return Buffer.from(out as ArrayBuffer);
}
