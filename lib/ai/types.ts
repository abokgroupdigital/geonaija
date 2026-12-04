export type ProviderId = "openai" | "anthropic" | "google";

export type AITask =
  | "TUTORING"
  | "RESEARCH"
  | "EXAM_PREPARATION"
  | "PROJECT_DESIGN"
  | "DOCUMENT_ANALYSIS"
  | "DATA_ANALYSIS"
  | "STEM_PROBLEM"
  | "TRAVEL"
  | "GEONAIJA_KNOWLEDGE"
  | "GENERAL_QA"
  | "PRESENTATION"
  | "VERIFICATION";

export type AgentId =
  | "tutor"
  | "stem"
  | "research"
  | "project"
  | "verification"
  | "travel"
  | "knowledge"
  | "coach";

export interface AIModelConfig {
  slot: 1 | 2 | 3;
  provider: ProviderId;
  name: string;
  /** Rough USD per 1M tokens, used only for cost estimates. */
  inputPer1M?: number;
  outputPer1M?: number;
}

export interface AIRequest {
  system?: string;
  prompt: string;
  maxOutputTokens?: number;
  temperature?: number;
}

export interface AIUsage {
  inputTokens: number;
  outputTokens: number;
  costUsd: number | null;
}

export interface AIResponse {
  text: string;
  provider: ProviderId;
  model: string;
  slot: 1 | 2 | 3;
  usage: AIUsage;
  latencyMs: number;
  usedFallback: boolean;
}

/** Everything an AI provider adapter must do. Swap implementations freely. */
export interface AIProvider {
  id: ProviderId;
  generate(model: AIModelConfig, req: AIRequest): Promise<{
    text: string;
    inputTokens: number;
    outputTokens: number;
  }>;
}

export type SourceKind = "USER_DOCUMENT" | "EXTERNAL_SOURCE" | "GEONAIJA_DATABASE" | "MODEL_KNOWLEDGE";

export interface ContextItem {
  kind: SourceKind;
  label: string;
  text: string;
  page?: number;
  section?: string;
  url?: string;
  score?: number;
}

export interface Classification {
  task: AITask;
  agent: AgentId;
  complexity: "simple" | "complex";
  needsRetrieval: boolean;
  needsLiveData: boolean;
  needsDeterministicTools: boolean;
  verify: boolean;
  reasons: string[];
}
