import { generateJSON, getProviderConfig } from "../ai/providers";

export type VerificationDecision = "ACCEPT" | "REJECT" | "REVIEW";

export interface CandidateChange {
  entityType: string;
  entityId: string;
  field: string;
  oldValue: unknown;
  proposedValue: unknown;
  evidence: string;
  sourceUrl: string;
  sourceTitle?: string;
  sourceDate?: string;
  risk: "LOW" | "MEDIUM" | "HIGH";
}

export interface ModelVerdict {
  decision: VerificationDecision;
  confidence: number;
  evidenceSupported: boolean;
  contradictionDetected: boolean;
  reason: string;
}

const validateVerdict = (value: unknown): ModelVerdict => {
  if (!value || typeof value !== "object") throw new Error("Invalid verification response");
  const v = value as Record<string, unknown>;
  if (!["ACCEPT", "REJECT", "REVIEW"].includes(String(v.decision))) throw new Error("Invalid decision");
  if (typeof v.confidence !== "number" || v.confidence < 0 || v.confidence > 1) throw new Error("Invalid confidence");
  if (typeof v.evidenceSupported !== "boolean" || typeof v.contradictionDetected !== "boolean" || typeof v.reason !== "string") {
    throw new Error("Invalid verification fields");
  }
  return v as unknown as ModelVerdict;
};

export async function verifyCandidateChange(change: CandidateChange) {
  const configs = ([1, 2, 3] as const).map((slot) => getProviderConfig(slot));
  const prompt = [
    "Independently assess this proposed factual data change using only the supplied evidence.",
    "Do not use model memory as proof. If evidence is insufficient, choose REVIEW.",
    "Return JSON: {decision: ACCEPT|REJECT|REVIEW, confidence: 0..1, evidenceSupported: boolean, contradictionDetected: boolean, reason: string}.",
    JSON.stringify(change),
  ].join("\n\n");

  const results = await Promise.all(configs.map(async (config, index) => {
    if (!config) return { slot: index + 1, provider: null, verdict: null, error: "Provider not configured" };
    try {
      const verdict = await generateJSON(config,
        "You are an independent fact-checking reviewer. Evaluate evidence quality and whether it directly supports the proposed value.",
        prompt,
        validateVerdict,
      );
      return { slot: index + 1, provider: config.provider, verdict, error: null };
    } catch (error) {
      return { slot: index + 1, provider: config.provider, verdict: null, error: error instanceof Error ? error.message : "Verification failed" };
    }
  }));

  const valid = results.flatMap((r) => r.verdict ? [r.verdict] : []);
  const accepts = valid.filter((v) => v.decision === "ACCEPT" && v.evidenceSupported && !v.contradictionDetected && v.confidence >= 0.8).length;
  const rejects = valid.filter((v) => v.decision === "REJECT").length;
  const allThreeSucceeded = valid.length === 3;
  const highRisk = change.risk === "HIGH";

  // This module never writes to production data. Human approval remains mandatory for high-risk changes.
  const outcome = !allThreeSucceeded || highRisk
    ? "HUMAN_REVIEW"
    : accepts === 3
      ? "ELIGIBLE_FOR_REVIEW"
      : rejects >= 2
        ? "REJECTED"
        : "HUMAN_REVIEW";

  return {
    outcome,
    consensus: accepts / 3,
    requiresHumanApproval: true,
    results,
  } as const;
}
