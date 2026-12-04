import { classify } from "./classifier";
import { AGENTS, MEDICAL_NOTICE } from "./agents/definitions";
import { AIRouter, AIUnavailableError } from "./router";
import { verifyAnswer, type AnswerVerification } from "./verify";
import { extractCalculations } from "./tools/calculator";
import type { AIResponse, AgentId, Classification, ContextItem } from "./types";

export type OrchestratorStatus = "OK" | "FALLBACK_OK" | "UNCERTAIN" | "FAILED";

export interface OrchestratorResult {
  answer: string;
  status: OrchestratorStatus;
  classification: Classification;
  sources: Pick<ContextItem, "kind" | "label" | "page" | "section" | "url">[];
  verification?: { verified: boolean; confidence: number | null; issues: string[] };
  model?: { provider: string; name: string };
}

export interface UsageRecord {
  userId?: string | null;
  task: string;
  agent: string;
  response?: AIResponse;
  status: OrchestratorStatus;
  verified?: boolean;
  confidence?: number | null;
  error?: string;
}

export interface OrchestratorDeps {
  router: AIRouter;
  retrieve: (c: Classification, message: string, o: { userId?: string | null; documentIds?: string[] }) => Promise<ContextItem[]>;
  log: (r: UsageRecord) => Promise<void>;
}

const LABEL: Record<ContextItem["kind"], string> = {
  USER_DOCUMENT: "USER DOCUMENT",
  EXTERNAL_SOURCE: "EXTERNAL SOURCE",
  GEONAIJA_DATABASE: "GEONAIJA DATABASE",
  MODEL_KNOWLEDGE: "MODEL KNOWLEDGE",
};

export function renderContext(items: ContextItem[], tools: string[] = []): string {
  const blocks = items.map((i) => {
    const loc = [i.page ? `p.${i.page}` : "", i.section ?? ""].filter(Boolean).join(", ");
    return `[${LABEL[i.kind]}: ${i.label}${loc ? ` (${loc})` : ""}]\n${i.text}`;
  });
  for (const t of tools) blocks.push(`[TOOL RESULT]\n${t}`);
  return blocks.join("\n\n");
}

const MEDICAL = /\b(anatomy|physiology|pharmacology|pathology|diagnos|symptom|dosage|clinical|patient|medicine|disease)\b/i;
const MAX_MESSAGE_CHARS = 8000;

export class Orchestrator {
  constructor(private readonly deps: OrchestratorDeps) {}

  async handle(input: { message: string; userId?: string | null; documentIds?: string[]; forceAgent?: AgentId; history?: { role: "user" | "assistant"; content: string }[] }): Promise<OrchestratorResult> {
    const message = input.message.trim().slice(0, MAX_MESSAGE_CHARS);
    const classification = classify(message, { hasDocuments: Boolean(input.documentIds?.length) });
    if (input.forceAgent) { classification.agent = input.forceAgent; classification.reasons.push(`mode forced: ${input.forceAgent}`); }
    const agent = AGENTS[classification.agent];

    // 1. Retrieval (failures degrade gracefully to model knowledge).
    let items: ContextItem[] = [];
    try {
      items = await this.deps.retrieve(classification, message, { userId: input.userId, documentIds: input.documentIds });
    } catch (e) {
      console.warn("retrieval failed", e instanceof Error ? e.message : e);
    }

    // 2. Deterministic tools: arithmetic is never left to the LLM.
    const toolLines = classification.needsDeterministicTools || classification.task === "TRAVEL"
      ? extractCalculations(message).map((c) => `${c.expression} = ${c.result}`)
      : [];

    const context = renderContext(items, toolLines);
    const history = (input.history ?? []).slice(-6).map((h) => `${h.role.toUpperCase()}: ${h.content.slice(0, 1500)}`).join("\n");
    const prompt = [history && `CONVERSATION SO FAR:\n${history}`, context && `CONTEXT:\n${context}`, `USER REQUEST:\n${message}`].filter(Boolean).join("\n\n");

    // 3. Generate.
    let response: AIResponse;
    try {
      response = await this.deps.router.generate({ system: agent.system, prompt, maxOutputTokens: classification.complexity === "complex" ? 2000 : 1000 }, agent.preferredSlots);
    } catch (e) {
      const err = e instanceof AIUnavailableError ? e : new Error(String(e));
      await this.safeLog({ userId: input.userId, task: classification.task, agent: agent.id, status: "FAILED", error: err.message });
      return { answer: "GeoNaija AI is temporarily unavailable. Please try again in a moment.", status: "FAILED", classification, sources: [] };
    }

    let answer = response.text;
    let status: OrchestratorStatus = response.usedFallback ? "FALLBACK_OK" : "OK";
    let ver: AnswerVerification | null = null;

    // 4. Verify only where an error is costly (cost control).
    if (classification.verify && this.deps.router.models.length > 1) {
      ver = await verifyAnswer(this.deps.router, { question: message, answer, context, excludeSlot: response.slot });
      if (ver.verdict?.verdict === "INCORRECT") {
        try {
          const retry = await this.deps.router.generate(
            { system: agent.system, prompt: `${prompt}\n\nA reviewer found these problems with a previous draft — fix them:\n- ${ver.verdict.issues.join("\n- ")}`, maxOutputTokens: 2000 },
            agent.preferredSlots,
          );
          const again = await verifyAnswer(this.deps.router, { question: message, answer: retry.text, context, excludeSlot: retry.slot });
          answer = retry.text;
          response = retry;
          ver = again;
        } catch {
          /* keep first draft; it will be flagged below */
        }
      }
      if (!ver.verified) {
        status = "UNCERTAIN";
        answer = `⚠️ I could not independently confirm this answer, so please double-check it against your textbook or lecturer.\n\n${answer}`;
      }
    }

    if (classification.needsLiveData) {
      answer += "\n\nNote: prices, opening hours, weather and security conditions can change. GeoNaija did not check live sources for this plan — confirm before you book.";
    }
    if (MEDICAL.test(message)) answer += `\n\n${MEDICAL_NOTICE}`;

    await this.safeLog({
      userId: input.userId, task: classification.task, agent: agent.id, response, status,
      verified: ver?.verified, confidence: ver?.verdict?.confidence ?? null,
    });

    return {
      answer,
      status,
      classification,
      sources: items.map(({ kind, label, page, section, url }) => ({ kind, label, page, section, url })),
      verification: ver ? { verified: ver.verified, confidence: ver.verdict?.confidence ?? null, issues: ver.verdict?.issues ?? [] } : undefined,
      model: { provider: response.provider, name: response.model },
    };
  }

  private async safeLog(r: UsageRecord) {
    try { await this.deps.log(r); } catch (e) { console.warn("usage log failed", e instanceof Error ? e.message : e); }
  }
}
