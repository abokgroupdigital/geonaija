import type { ZodType } from "zod";

/** Pulls the first balanced JSON object out of model output (handles ```json fences and chatter). */
export function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  if (start === -1) throw new Error("No JSON object found in model output");
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < candidate.length; i++) {
    const c = candidate[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return JSON.parse(candidate.slice(start, i + 1));
    }
  }
  throw new Error("Unbalanced JSON in model output");
}

/** Strict: returns the parsed value or null. Callers must treat null as "verifier produced nothing usable". */
export function parseStrict<T>(text: string, schema: ZodType<T>): T | null {
  try {
    const r = schema.safeParse(extractJson(text));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}
