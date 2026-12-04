export interface Rankable {
  id: string;
  content: string;
  embedding?: number[];
}

const STOP = new Set("a an the and or of to in on for with is are was were be by as at it this that from what which who how why when where do does did can could should would about into than then also not".split(" "));

export function tokenize(s: string): string[] {
  return s.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w.length > 1 && !STOP.has(w));
}

export function cosine(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let d = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) { d += a[i] * b[i]; na += a[i] * a[i]; nb += b[i] * b[i]; }
  return na && nb ? d / Math.sqrt(na * nb) : 0;
}

/** BM25 lexical scores — works with zero API keys, good for low-bandwidth/offline-first setups. */
export function bm25(query: string, docs: Rankable[], k1 = 1.5, b = 0.75): Map<string, number> {
  const qTerms = [...new Set(tokenize(query))];
  const toks = docs.map((d) => tokenize(d.content));
  const avg = toks.reduce((a, t) => a + t.length, 0) / Math.max(1, toks.length);
  const df = new Map<string, number>();
  for (const t of toks) for (const w of new Set(t)) df.set(w, (df.get(w) ?? 0) + 1);
  const N = docs.length;
  const out = new Map<string, number>();
  docs.forEach((d, i) => {
    const tf = new Map<string, number>();
    for (const w of toks[i]) tf.set(w, (tf.get(w) ?? 0) + 1);
    let s = 0;
    for (const q of qTerms) {
      const f = tf.get(q) ?? 0;
      if (!f) continue;
      const idf = Math.log(1 + (N - (df.get(q) ?? 0) + 0.5) / ((df.get(q) ?? 0) + 0.5));
      s += idf * ((f * (k1 + 1)) / (f + k1 * (1 - b + (b * toks[i].length) / (avg || 1))));
    }
    out.set(d.id, s);
  });
  return out;
}

/** Hybrid ranking: BM25 (normalised) blended with embedding cosine when both sides have embeddings. */
export function rankHybrid(query: string, docs: Rankable[], queryEmbedding?: number[], topK = 5) {
  const lex = bm25(query, docs);
  const maxLex = Math.max(1e-9, ...lex.values());
  return docs
    .map((d) => {
      const l = (lex.get(d.id) ?? 0) / maxLex;
      const hasVec = queryEmbedding && d.embedding && d.embedding.length === queryEmbedding.length;
      const score = hasVec ? 0.35 * l + 0.65 * Math.max(0, cosine(queryEmbedding!, d.embedding!)) : l;
      return { doc: d, score };
    })
    .filter((r) => r.score > 0.05)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK);
}
