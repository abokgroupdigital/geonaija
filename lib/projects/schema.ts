import { z } from "zod";

export const THEMES = ["academic", "medical", "engineering", "technology", "research", "business", "minimal", "modern", "nigerian"] as const;
export type ThemeName = (typeof THEMES)[number];

const hex = z.string().regex(/^#?[0-9a-fA-F]{6}$/);

export const ChartSchema = z.object({
  type: z.enum(["bar", "line", "pie"]),
  title: z.string().max(120).optional(),
  labels: z.array(z.string().max(40)).min(1).max(20),
  series: z.array(z.object({ name: z.string().max(60), values: z.array(z.number()).min(1).max(20) })).min(1).max(4),
});

export const SectionSchema = z.object({
  heading: z.string().min(1).max(120),
  body: z.string().max(6000).optional(),
  bullets: z.array(z.string().max(300)).max(30).optional(),
  table: z.object({ headers: z.array(z.string().max(60)).min(1).max(8), rows: z.array(z.array(z.string().max(120)).max(8)).max(25) }).optional(),
  chart: ChartSchema.optional(),
});

export const ProjectSpecSchema = z.object({
  title: z.string().min(1).max(160),
  subtitle: z.string().max(200).optional(),
  author: z.string().max(120).optional(),
  institution: z.string().max(160).optional(),
  theme: z.enum(THEMES).default("academic"),
  branding: z.object({ primary: hex.optional(), accent: hex.optional(), tagline: z.string().max(120).optional() }).default({}),
  sections: z.array(SectionSchema).min(1).max(40),
  references: z.array(z.string().max(500)).max(80).default([]),
});
export type ProjectSpec = z.infer<typeof ProjectSpecSchema>;
export type Section = z.infer<typeof SectionSchema>;

export interface Palette { primary: string; accent: string; bg: string; text: string; muted: string; headingFont: string; bodyFont: string }

const P = (primary: string, accent: string, bg = "FFFFFF", text = "111827", muted = "6B7280", headingFont = "Georgia", bodyFont = "Calibri"): Palette => ({ primary, accent, bg, text, muted, headingFont, bodyFont });
export const PALETTES: Record<ThemeName, Palette> = {
  academic: P("1E3A5F", "B8860B", "FFFFFF", "111827", "6B7280", "Georgia"),
  medical: P("0F766E", "0EA5E9"),
  engineering: P("B45309", "1F2937", "FFFFFF", "111827", "6B7280", "Arial"),
  technology: P("4338CA", "06B6D4", "F8FAFC", "0F172A", "64748B", "Arial"),
  research: P("5B21B6", "D97706", "FFFFFF", "111827", "6B7280", "Georgia"),
  business: P("111827", "16A34A", "FFFFFF", "111827", "6B7280", "Arial"),
  minimal: P("111827", "6B7280", "FFFFFF", "111827", "9CA3AF", "Arial"),
  modern: P("DB2777", "F59E0B", "FFFFFF", "111827", "6B7280", "Arial"),
  nigerian: P("0A5C36", "D4A017", "F7F8F5", "111827", "6B7280", "Georgia"),
};

export function resolvePalette(spec: ProjectSpec): Palette {
  const base = PALETTES[spec.theme];
  const clean = (c?: string) => (c ? c.replace("#", "").toUpperCase() : undefined);
  return { ...base, primary: clean(spec.branding.primary) ?? base.primary, accent: clean(spec.branding.accent) ?? base.accent };
}

export const MAX_BULLETS_PER_SLIDE = 6;

/** Splits long bullet lists so slides never get crowded. */
export function paginateBullets(bullets: string[], per = MAX_BULLETS_PER_SLIDE): string[][] {
  const out: string[][] = [];
  for (let i = 0; i < bullets.length; i += per) out.push(bullets.slice(i, i + per));
  return out;
}

export function safeFileBase(title: string): string {
  return title.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-").slice(0, 60) || "geonaija-project";
}
