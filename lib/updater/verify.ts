import type { AIRouter } from "@/lib/si/router";
import { parseStrict } from "@/lib/si/json";
import { VerifierOutputSchema, type VerifierOutput } from "./verifier-schema";

export interface VerifierInput {
  entityType: string;
  entityName: string;
  field: string;
  oldValue: unknown;
  proposedValue: unknown;
  quote: string;
  excerpt: string;
  source: { name: string; url: string; authority: string; reliability: number; fetchedAt: string };
}

export interface VerifierRun {
  slot: 1 | 2 | 3;
  provider: string | null;
  model: string | null;
  output: VerifierOutput | null;
  error?: string;
}

const SYSTEM = `You are an independent fact-verification process for a data platform about Nigeria.
You decide ONLY from the evidence supplied. Do not use memory to fill gaps; if the evidence does not clearly support the proposed value, do not accept it.
Respond with ONLY a JSON object with exactly these keys:
{"decision":"ACCEPT"|"REJECT"|"UNSURE","confidence":0..1,"reason":"short","evidence_supported":true|false,"source_quality":"HIGH"|"MEDIUM"|"LOW","contradiction_detected":true|false,"needs_human_review":true|false}`;

export function buildVerifierPrompt(i: VerifierInput): string {
  return `ENTITY: ${i.entityType} — ${i.entityName}
FIELD: ${i.field}
EXISTING VALUE: ${JSON.stringify(i.oldValue)}
PROPOSED VALUE: ${JSON.stringify(i.proposedValue)}

SOURCE: ${i.source.name} <${i.source.url}>
SOURCE AUTHORITY: ${i.source.authority}; registry reliability ${i.source.reliability}
RETRIEVED: ${i.source.fetchedAt}

EVIDENCE QUOTE:
"${i.quote}"

SURROUNDING SOURCE TEXT:
${i.excerpt}

Does the evidence support replacing the existing value with the proposed value? Consider recency, whether the source is authoritative for this field, and whether anything in the text contradicts the proposal.`;
}

/** Runs the three configured model slots independently. Slots are never substituted for each other. */
export async function runVerifiers(router: AIRouter, input: VerifierInput): Promise<VerifierRun[]> {
  const prompt = buildVerifierPrompt(input);
  const configured = new Map(router.models.map((m) => [m.slot, m]));
  const slots: (1 | 2 | 3)[] = [1, 2, 3];
  return Promise.all(
    slots.map(async (slot): Promise<VerifierRun> => {
      const m = configured.get(slot);
      if (!m) return { slot, provider: null, model: null, output: null, error: "model slot not configured" };
      try {
        const r = await router.generateOnSlot(slot, { system: SYSTEM, prompt, temperature: 0, maxOutputTokens: 500 });
        const output = parseStrict(r.text, VerifierOutputSchema);
        return { slot, provider: r.provider, model: r.model, output, error: output ? undefined : "invalid verifier JSON" };
      } catch (e) {
        return { slot, provider: m.provider, model: m.name, output: null, error: e instanceof Error ? e.message : String(e) };
      }
    }),
  );
}

export function excerptAround(text: string, quote: string, radius = 1200): string {
  const idx = text.toLowerCase().indexOf(quote.toLowerCase().slice(0, 40));
  if (idx < 0) return text.slice(0, radius * 2);
  return text.slice(Math.max(0, idx - radius), Math.min(text.length, idx + quote.length + radius));
}
