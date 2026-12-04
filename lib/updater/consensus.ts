import type { Sensitivity } from "./policy";
import type { VerifierOutput } from "./verifier-schema";

export type ConsensusStatus = "AUTO_APPROVED" | "NEEDS_HUMAN_REVIEW" | "REJECTED";

export interface ConsensusInput {
  /** One entry per verifier slot; null = verifier failed or returned invalid output. */
  results: (VerifierOutput | null)[];
  sensitivity: Sensitivity;
  /** True only if the quoted evidence was found verbatim in the stored snapshot. */
  evidenceQuoteFound: boolean;
  sourceReliability: number; // 0..1 from the approved-source registry
  config?: Partial<ConsensusConfig>;
}

export interface ConsensusConfig {
  minConfidence: number;
  minSourceReliability: number;
  /** Highest sensitivity that may be auto-approved. Default LOW (conservative). */
  autoApproveMaxSensitivity: Sensitivity;
  requiredVerifiers: number;
}

export const DEFAULT_CONSENSUS: ConsensusConfig = {
  minConfidence: 0.85,
  minSourceReliability: 0.8,
  autoApproveMaxSensitivity: "LOW",
  requiredVerifiers: 3,
};

const RANK: Record<Sensitivity, number> = { LOW: 0, MEDIUM: 1, HIGH: 2 };

export interface ConsensusOutcome {
  status: ConsensusStatus;
  label: string; // e.g. "3/3 ACCEPT"
  confidence: number; // mean confidence of valid verifiers
  reason: string;
  accepts: number;
  rejects: number;
  unsure: number;
  invalid: number;
}

/**
 * Deterministic consensus. A single verifier can never push a change through, and
 * consensus never overrides missing evidence or high sensitivity.
 */
export function decideConsensus(input: ConsensusInput): ConsensusOutcome {
  const cfg = { ...DEFAULT_CONSENSUS, ...input.config };
  const valid = input.results.filter((r): r is VerifierOutput => r !== null);
  const invalid = input.results.length - valid.length;
  const accepts = valid.filter((r) => r.decision === "ACCEPT").length;
  const rejects = valid.filter((r) => r.decision === "REJECT").length;
  const unsure = valid.filter((r) => r.decision === "UNSURE").length;
  const confidence = valid.length ? valid.reduce((a, r) => a + r.confidence, 0) / valid.length : 0;
  const total = input.results.length;
  const label = `${accepts}/${total} ACCEPT`;
  const out = (status: ConsensusStatus, reason: string): ConsensusOutcome => ({ status, label, confidence, reason, accepts, rejects, unsure, invalid });

  if (!input.evidenceQuoteFound) return out("REJECTED", "The quoted evidence was not found in the retrieved source text.");
  if (valid.length === 0) return out("REJECTED", "No verifier produced a valid result.");
  if (accepts === 0) return out("REJECTED", "No verifier accepted the change.");
  if (accepts === 1 && rejects >= 2) return out("REJECTED", "Majority of verifiers rejected the change.");

  const anyContradiction = valid.some((r) => r.contradiction_detected);
  const anyFlag = valid.some((r) => r.needs_human_review);
  const allSupported = valid.every((r) => r.evidence_supported);
  const allHighQuality = valid.every((r) => r.source_quality === "HIGH");

  if (RANK[input.sensitivity] > RANK[cfg.autoApproveMaxSensitivity]) {
    return out("NEEDS_HUMAN_REVIEW", `${input.sensitivity}-risk data always requires human approval.`);
  }
  if (invalid > 0 || valid.length < cfg.requiredVerifiers) return out("NEEDS_HUMAN_REVIEW", "Not all verifiers returned a valid result.");
  if (accepts < cfg.requiredVerifiers) return out("NEEDS_HUMAN_REVIEW", `Only ${accepts}/${total} verifiers accepted.`);
  if (anyContradiction) return out("NEEDS_HUMAN_REVIEW", "A verifier detected a contradiction.");
  if (anyFlag) return out("NEEDS_HUMAN_REVIEW", "A verifier requested human review.");
  if (!allSupported) return out("NEEDS_HUMAN_REVIEW", "Not every verifier found the evidence sufficient.");
  if (!allHighQuality) return out("NEEDS_HUMAN_REVIEW", "Source quality was not rated HIGH by every verifier.");
  if (input.sourceReliability < cfg.minSourceReliability) return out("NEEDS_HUMAN_REVIEW", "Source reliability is below the auto-approval threshold.");
  if (valid.some((r) => r.confidence < cfg.minConfidence)) return out("NEEDS_HUMAN_REVIEW", "A verifier's confidence was below the threshold.");

  return out("AUTO_APPROVED", "3/3 verifiers accepted with high-quality evidence and no contradictions.");
}
