/** "groq" and "openrouter" are OpenAI-compatible presets; "openai-compatible" is any other such endpoint (set AI_MODEL_N_BASE_URL). */
export type ProviderId = "openai" | "anthropic" | "google" | "groq" | "openrouter" | "openai-compatible";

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
  /** Per-slot key from AI_MODEL_N_API_KEY. Optional: the provider-wide key (e.g. OPENAI_API_KEY) is used when absent. Server-side only. */
  apiKey?: string;
  /** Endpoint for OpenAI-compatible providers (preset for groq / openrouter; AI_MODEL_N_BASE_URL overrides). */
  baseUrl?: string;
  /** Rough USD per 1M tokens, used only for cost estimates. */
  inputPer1M?: number;
  outputPer1M?: number;
  /**
   * What the operator says this model is good at (AI_MODEL_N_CAPABILITIES, comma-separated). Nothing is assumed
   * from a model's name: a capability exists only if it is declared here (or is a documented provider default, see config.ts).
   */
  capabilities?: Capability[];
}

export const CAPABILITIES = ["fast", "reasoning", "math", "code", "research", "vision", "structured"] as const;
export type Capability = (typeof CAPABILITIES)[number];

export interface ImageInput { mediaType: string; data: Uint8Array }

export interface AIRequest {
  system?: string;
  prompt: string;
  maxOutputTokens?: number;
  temperature?: number;
  /** Per-attempt timeout. The router lowers it so that all attempts together fit inside the request's time budget. */
  timeoutMs?: number;
  /** Images for visual questions. Only models with the "vision" capability are asked to handle these. */
  images?: ImageInput[];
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
