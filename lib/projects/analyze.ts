/** Deterministic extraction of hard limits from lecturer instructions. The AI handles the softer parts. */
export interface HardLimits {
  maxPages?: number;
  maxSlides?: number;
  maxWords?: number;
  referencingStyle?: string;
}

const STYLES = ["APA", "Harvard", "MLA", "Chicago", "IEEE", "Vancouver"];

export function extractHardLimits(text: string): HardLimits {
  const out: HardLimits = {};
  const pages = text.match(/(?:not\s+(?:more|exceed(?:ing)?)\s+(?:than\s+)?|maximum of|max(?:imum)?\.?:?|up to|at most|limit(?:ed)? to|within)\s*(\d{1,3})\s*pages?/i) ?? text.match(/(\d{1,3})\s*pages?\s*(?:maximum|max|limit)/i);
  if (pages) out.maxPages = Number(pages[1]);
  const slides = text.match(/(?:not\s+(?:more|exceed(?:ing)?)\s+(?:than\s+)?|maximum of|max(?:imum)?\.?:?|up to|at most|limit(?:ed)? to|within)\s*(\d{1,3})\s*slides?/i) ?? text.match(/(\d{1,3})\s*slides?\s*(?:maximum|max|limit)/i);
  if (slides) out.maxSlides = Number(slides[1]);
  const words = text.match(/(\d{1,2}[,.]?\d{3})\s*words?/i);
  if (words) out.maxWords = Number(words[1].replace(/[,.]/g, ""));
  const style = STYLES.find((s) => new RegExp(`\\b${s}\\b`, "i").test(text));
  if (style) out.referencingStyle = style;
  return out;
}
