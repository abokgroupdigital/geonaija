import { z } from "zod";

/** Strict schema from the spec. Free-form output is never trusted. */
export const VerifierOutputSchema = z.object({
  decision: z.enum(["ACCEPT", "REJECT", "UNSURE"]),
  confidence: z.number().min(0).max(1),
  reason: z.string().min(1).max(1000),
  evidence_supported: z.boolean(),
  source_quality: z.enum(["HIGH", "MEDIUM", "LOW"]),
  contradiction_detected: z.boolean(),
  needs_human_review: z.boolean(),
});
export type VerifierOutput = z.infer<typeof VerifierOutputSchema>;
