export interface PageText {
  page?: number;
  text: string;
}
export interface Chunk {
  index: number;
  content: string;
  page?: number;
  section?: string;
}

const HEADING = /^(?:#{1,4}\s+.+|\d+(?:\.\d+)*\.?\s+[A-Z][^\n]{2,80}|[A-Z][A-Z0-9 ,&:\-]{4,80})$/;

/**
 * Paragraph-aware chunker that keeps page numbers and the most recent heading.
 * Budget is in words; chunks never straddle pages so citations stay accurate.
 */
export function chunkPages(pages: PageText[], maxWords = 220, overlapWords = 30): Chunk[] {
  const chunks: Chunk[] = [];
  let section: string | undefined;

  for (const pg of pages) {
    const paras = pg.text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    let buf: string[] = [];
    let bufWords = 0;

    const flush = () => {
      if (!buf.length) return;
      const content = buf.join("\n\n");
      chunks.push({ index: chunks.length, content, page: pg.page, section });
      const tail = content.split(/\s+/).slice(-overlapWords).join(" ");
      buf = overlapWords > 0 && tail ? [tail] : [];
      bufWords = overlapWords > 0 ? tail.split(/\s+/).length : 0;
    };

    for (const para of paras) {
      const firstLine = para.split("\n")[0].trim();
      if (para.split("\n").length === 1 && HEADING.test(firstLine) && firstLine.split(/\s+/).length <= 12) {
        section = firstLine.replace(/^#+\s*/, "");
      }
      const words = para.split(/\s+/);
      if (words.length > maxWords) {
        // Very long paragraph: split by words.
        for (let i = 0; i < words.length; i += maxWords - overlapWords) {
          if (bufWords + Math.min(maxWords, words.length - i) > maxWords) flush();
          buf.push(words.slice(i, i + maxWords).join(" "));
          bufWords += Math.min(maxWords, words.length - i);
          flush();
        }
        continue;
      }
      if (bufWords + words.length > maxWords) flush();
      buf.push(para);
      bufWords += words.length;
    }
    // Final flush for the page, without carrying overlap into the next page.
    if (buf.length && buf.join("").trim()) {
      const content = buf.join("\n\n");
      const last = chunks[chunks.length - 1];
      if (!(last && last.page === pg.page && last.content.endsWith(content))) {
        chunks.push({ index: chunks.length, content, page: pg.page, section });
      }
    }
  }
  return chunks.map((c, i) => ({ ...c, index: i }));
}
