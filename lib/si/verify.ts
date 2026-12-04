import { z } from "zod";
import { parseStrict } from "./json";
import type { AIRouter } from "./router";
import type { AIResponse } from "./types";

export const AnswerVerdictSchema = z.object({
  verdict: z.enum(["CORRECT", "INCORRECT", "UNSURE"]),
  confidence: z.number().min(0).max(1),
  issues: z.array(z.string()).max(10).default([]),
});
export type AnswerVerdict = z.infer<typeof AnswerVerdictSchema>;

export interface AnswerVerification {
  verified: boolean;
  verdict: AnswerVerdict | null;
  verifierSlot: number | null;
  response?: AIResponse;
}

const INSTRUCTIONS = `You are an independent verifier. Do NOT assume the answer is right.
Check it against the question and the context. Re-derive any calculation yourself.
Respond with ONLY a JSON object: {"verdict":"CORRECT"|"INCORRECT"|"UNSURE","confidence":0..1,"issues":["..."]}`;

/**
 * Asks a *different* configured model to critique an answer.
 * A CORRECT verdict raises confidence; it never counts as proof by itself.
 */
export async function verifyAnswer(
  router: AIRouter,
  params: { question: string; answer: string; context: string; excludeSlot: number },
): Promise<AnswerVerification> {
  const candidates = router.models.filter((m) => m.slot !== params.excludeSlot);
  for (const m of candidates) {
    try {
      const response = await router.generateOnSlot(m.slot, {
        system: INSTRUCTIONS,
        prompt: `QUESTION:\n${params.question}\n\nCONTEXT:\n${params.context || "(none)"}\n\nANSWER TO CHECK:\n${params.answer}`,
        temperature: 0,
        maxOutputTokens: 600,
      });
      const verdict = parseStrict(response.text, AnswerVerdictSchema);
      if (!verdict) continue; // unusable output: try the next verifier
      return { verified: verdict.verdict === "CORRECT" && verdict.confidence >= 0.7, verdict, verifierSlot: m.slot, response };
    } catch {
      continue;
    }
  }
  return { verified: false, verdict: null, verifierSlot: null };
}
