import { AlignmentType, Document, HeadingLevel, Packer, Paragraph, Table, TableCell, TableRow, TextRun, WidthType, ShadingType } from "docx";
import { resolvePalette, type ProjectSpec } from "./schema";

export async function buildDocx(spec: ProjectSpec): Promise<Buffer> {
  const pal = resolvePalette(spec);
  const kids: (Paragraph | Table)[] = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 2400, after: 200 }, children: [new TextRun({ text: spec.title, bold: true, size: 56, color: pal.primary, font: pal.headingFont })] }),
  ];
  if (spec.subtitle) kids.push(new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: spec.subtitle, size: 28, color: pal.accent, font: pal.bodyFont })] }));
  const who = [spec.author, spec.institution].filter(Boolean).join(" · ");
  if (who) kids.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 600 }, children: [new TextRun({ text: who, size: 24, font: pal.bodyFont })], pageBreakBefore: false }));

  spec.sections.forEach((sec, idx) => {
    kids.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: idx === 0, spacing: { before: 300, after: 120 }, children: [new TextRun({ text: sec.heading, color: pal.primary, font: pal.headingFont, bold: true })] }));
    if (sec.body) for (const p of sec.body.split(/\n\s*\n/)) kids.push(new Paragraph({ spacing: { after: 120 }, children: [new TextRun({ text: p.trim(), font: pal.bodyFont, size: 22 })] }));
    for (const b of sec.bullets ?? []) kids.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: b, font: pal.bodyFont, size: 22 })] }));
    if (sec.table) {
      const cell = (t: string, head = false) => new TableCell({ width: { size: 100 / sec.table!.headers.length, type: WidthType.PERCENTAGE }, shading: head ? { type: ShadingType.CLEAR, fill: pal.primary, color: "auto" } : undefined, children: [new Paragraph({ children: [new TextRun({ text: t, bold: head, color: head ? "FFFFFF" : undefined, font: pal.bodyFont, size: 20 })] })] });
      kids.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [new TableRow({ children: sec.table.headers.map((h) => cell(h, true)) }), ...sec.table.rows.map((r) => new TableRow({ children: sec.table!.headers.map((_, i) => cell(r[i] ?? "")) }))] }));
    }
    if (sec.chart) {
      kids.push(new Paragraph({ spacing: { before: 120 }, children: [new TextRun({ text: `${sec.chart.title ?? "Chart data"} (${sec.chart.type})`, bold: true, font: pal.bodyFont, size: 22 })] }));
      sec.chart.labels.forEach((l, i) => kids.push(new Paragraph({ bullet: { level: 0 }, children: [new TextRun({ text: `${l}: ${sec.chart!.series.map((s) => `${s.name}=${s.values[i] ?? "-"}`).join(", ")}`, font: pal.bodyFont, size: 20 })] })));
    }
  });
  if (spec.references.length) {
    kids.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun({ text: "References", color: pal.primary, font: pal.headingFont, bold: true })] }));
    spec.references.forEach((r, i) => kids.push(new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: `[${i + 1}] ${r}`, font: pal.bodyFont, size: 20 })] })));
  }
  const doc = new Document({ title: spec.title, creator: spec.author ?? "GeoNaija", sections: [{ children: kids }] });
  return Buffer.from(await Packer.toBuffer(doc));
}
