import { z } from "zod";
import type { AIRouter } from "@/lib/si/router";
import { parseStrict } from "@/lib/si/json";
import { coerceValue, getFieldPolicy, valuesEqual } from "./policy";

export const CandidateSchema = z.object({
  candidates: z
    .array(z.object({ entity: z.string().min(1), field: z.string().min(1), value: z.unknown(), quote: z.string().min(8).max(600) }))
    .max(200),
});

export interface ExtractedCandidate {
  entityType: string;
  entityId: string;
  entityName: string;
  field: string;
  oldValue: unknown;
  proposedValue: string | number | string[];
  quote: string;
}

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/** The evidence quote must appear VERBATIM in the stored snapshot. This blocks hallucinated evidence. */
export function quoteInText(quote: string, text: string): boolean {
  return norm(text).includes(norm(quote));
}

export interface StateLike {
  id: string;
  name: string;
  [k: string]: unknown;
}

/** Pure validation of model-extracted candidates against real records, policy and the snapshot text. */
export function validateCandidates(
  raw: z.infer<typeof CandidateSchema>["candidates"],
  states: StateLike[],
  allowedFields: string[],
  snapshotText: string,
  max = 60,
): { accepted: ExtractedCandidate[]; skipped: { entity: string; field: string; reason: string }[] } {
  const byName = new Map(states.map((s) => [norm(s.name), s]));
  const accepted: ExtractedCandidate[] = [];
  const skipped: { entity: string; field: string; reason: string }[] = [];
  const seen = new Set<string>();

  for (const c of raw) {
    const skip = (reason: string) => skipped.push({ entity: c.entity, field: c.field, reason });
    const state = byName.get(norm(c.entity));
    if (!state) { skip("unknown entity"); continue; }
    if (!allowedFields.includes(c.field) || !getFieldPolicy("State", c.field)) { skip("field not allowed for this source"); continue; }
    let value: ExtractedCandidate["proposedValue"];
    try { value = coerceValue("State", c.field, c.value); } catch (e) { skip(e instanceof Error ? e.message : "invalid value"); continue; }
    if (!quoteInText(c.quote, snapshotText)) { skip("evidence quote not found in source"); continue; }
    const old = state[c.field];
    if (valuesEqual(old, value)) { skip("no change"); continue; }
    const key = `${state.id}:${c.field}`;
    if (seen.has(key)) { skip("duplicate candidate"); continue; }
    seen.add(key);
    accepted.push({ entityType: "State", entityId: state.id, entityName: state.name, field: c.field, oldValue: old ?? null, proposedValue: value, quote: c.quote });
    if (accepted.length >= max) break;
  }
  return { accepted, skipped };
}

export async function extractCandidates(
  router: AIRouter,
  params: { text: string; states: StateLike[]; allowedFields: string[]; sourceName: string; sourceUrl: string },
) {
  const excerpt = params.text.slice(0, 24_000);
  const prompt = `Source: ${params.sourceName} (${params.sourceUrl})
Allowed fields: ${params.allowedFields.join(", ")}
States: ${params.states.map((s) => s.name).join("; ")}

SOURCE TEXT:
${excerpt}

Extract only facts that the source text states EXPLICITLY about the listed states, for the allowed fields.
For each fact return the state name, the field, the value, and a verbatim "quote" copied exactly from the source text that supports it.
Do not infer, estimate or use outside knowledge. Respond with ONLY JSON: {"candidates":[{"entity":"","field":"","value":"","quote":""}]}`;
  const res = await router.generate({ system: "You extract structured facts from official documents. You never guess.", prompt, temperature: 0, maxOutputTokens: 3000 }, [2, 1, 3]);
  const parsed = parseStrict(res.text, CandidateSchema);
  if (!parsed) return { accepted: [], skipped: [{ entity: "-", field: "-", reason: "extractor returned invalid JSON" }], response: res };
  return { ...validateCandidates(parsed.candidates, params.states, params.allowedFields, params.text), response: res };
}
