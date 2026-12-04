import { classify } from "./classifier";
import type { ActivityId } from "./activities";
import type { ImageBlock, MessageBlocks } from "./blocks";
import { classifyAiError, redact, userFacingFailure, type AiErrorKind } from "./errors";
import { buildTripBudget, renderTripBudgetTable, type TripBudget } from "@/lib/travel/budget";
import { parseBudgetNaira, parseDays, parseTravellers } from "@/lib/travel/parse";
import { AGENTS, MEDICAL_NOTICE } from "./agents/definitions";
import { AIRouter, AIUnavailableError } from "./router";
import { verifyAnswer, type AnswerVerification } from "./verify";
import { extractCalculations } from "./tools/calculator";
import { analyzeTurn } from "./teaching/turn";
import { completeTurn, planTurn, type CompletedTurn, type LearnerSummary, type LearningEvent, type TeachPlan } from "./teaching/engine";
import { parseHidden } from "./teaching/protocol";
import { wantsLesson } from "./teaching/detect";
import { findQuadratic, renderQuadraticFacts, solveQuadratic } from "./teaching/math";
import { reviewReply, stripDisclaimers } from "./teaching/quality";
import type { LessonState } from "./teaching/types";
import type { AIResponse, AITask, AgentId, Capability, Classification, ContextItem, ImageInput } from "./types";

export type OrchestratorStatus = "OK" | "FALLBACK_OK" | "UNCERTAIN" | "FAILED";

export interface OrchestratorResult {
  answer: string;
  status: OrchestratorStatus;
  classification: Classification;
  sources: Pick<ContextItem, "kind" | "label" | "page" | "section" | "url">[];
  verification?: { verified: boolean; confidence: number | null; issues: string[] };
  model?: { provider: string; name: string };
  /** Structured extras (images, source notes, status) for the UI. `answer` stays plain Markdown for older callers. */
  blocks: MessageBlocks;
  /** Set when status is FAILED: why, without credentials. */
  failure?: { kinds: AiErrorKind[] };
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
  /** Optional verified-image lookup. Runs alongside generation; any failure just means "no images". */
  findImages?: (message: string, activity: ActivityId) => Promise<ImageBlock[]>;
  /** Optional student learning memory (signed-in students only). Failures never affect a lesson. */
  learner?: { load(userId: string): Promise<LearnerSummary | null>; record(userId: string, events: LearningEvent[]): Promise<void> };
}

/** Output budget per task. The old flat 1000 tokens truncated multi-day itineraries mid-table. */
function maxTokensFor(task: AITask, complexity: Classification["complexity"]): number {
  switch (task) {
    case "TRAVEL": return 3500;
    case "RESEARCH": case "PROJECT_DESIGN": return 3000;
    case "STEM_PROBLEM": case "DATA_ANALYSIS": case "EXAM_PREPARATION": return 2200;
    case "TUTORING": case "GEONAIJA_KNOWLEDGE": return complexity === "complex" ? 2200 : 1600;
    default: return complexity === "complex" ? 2000 : 1000;
  }
}

/** Capabilities a task wants. They only reorder models whose operator DECLARED them; nothing is assumed from model names. */
const WANTS: Partial<Record<AITask, Capability[]>> = {
  STEM_PROBLEM: ["math", "reasoning"], DATA_ANALYSIS: ["math"], RESEARCH: ["research", "reasoning"], PROJECT_DESIGN: ["reasoning"],
  TRAVEL: ["structured", "reasoning"], GENERAL_QA: ["fast"],
};

const REF_TAIL = /\n#{1,4}\s*(?:references?|sources?|bibliography|further reading|citations?)\b[^\n]*\n[\s\S]*$/i;

/**
 * A model may append a "References" list it made up. Unless a user document or external source was actually supplied,
 * replace that tail with a plain statement. (Database records are cited separately, in the Sources list.)
 */
export function stripUnverifiedReferences(answer: string, items: ContextItem[]): string {
  if (items.some((i) => i.kind === "USER_DOCUMENT" || i.kind === "EXTERNAL_SOURCE")) return answer;
  if (!REF_TAIL.test(answer)) return answer;
  return answer.replace(REF_TAIL, "\n\n## References\nGeoNaija SI did not consult any external publication for this answer, so it cannot list verified references. Check a textbook or an official source before you cite it.");
}

/** Where did this answer's facts come from? Stated by code from what was really retrieved — never by the model. */
export function provenanceNote(task: AITask, items: ContextItem[]): string | null {
  const db = items.some((i) => i.kind === "GEONAIJA_DATABASE");
  const doc = items.some((i) => i.kind === "USER_DOCUMENT");
  const ext = items.some((i) => i.kind === "EXTERNAL_SOURCE");
  const parts: string[] = [];
  if (db) parts.push("GeoNaija database records (listed under Sources)");
  if (doc) parts.push("your uploaded documents");
  if (ext) parts.push("external sources (listed under Sources)");
  if (parts.length) return `Based on ${parts.join(" and ")}, plus general AI knowledge where the sources are silent.`;
  // Teaching standard academic content is not "unverified knowledge", so TUTORING / EXAM_PREPARATION get no blanket disclaimer here:
  // the tutor states a specific limitation only when a syllabus was asked for and not checked (see teaching/engine.ts).
  if (["GEONAIJA_KNOWLEDGE", "TRAVEL", "RESEARCH"].includes(task)) return "No GeoNaija database record matched this question and no external source was consulted: this answer is general AI knowledge and has not been independently verified.";
  return null;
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

/** A short reply that mostly asks the learner something ("what is your topic and level?") contains no claim to verify. */
export function isClarifyingReply(answer: string): boolean {
  return answer.length <= 1800 && (answer.match(/\?/g) ?? []).length >= 2;
}

const MEDICAL = /\b(anatomy|physiology|pharmacology|pathology|diagnos|symptom|dosage|clinical|patient|medicine|disease)\b/i;
const MAX_MESSAGE_CHARS = 8000;

export class Orchestrator {
  constructor(private readonly deps: OrchestratorDeps) {}

  async handle(input: { message: string; userId?: string | null; documentIds?: string[]; forceAgent?: AgentId; activity?: ActivityId; /** The legacy /api/travel/plan endpoint renders its own budget split; it opts out of the table so two different budgets are never shown. */ skipTripTable?: boolean; images?: ImageInput[]; history?: { role: "user" | "assistant"; content: string }[]; /** The lesson in progress for this conversation (server-held, includes answer keys). */ lesson?: LessonState | null }): Promise<OrchestratorResult> {
    const message = input.message.trim().slice(0, MAX_MESSAGE_CHARS);
    const lessonActive = Boolean(input.lesson) && (!input.activity || ["learn", "exam", "ask"].includes(input.activity));
    const classification = classify(message, { hasDocuments: Boolean(input.documentIds?.length), activity: input.activity, lessonActive });
    if (input.forceAgent) { classification.agent = input.forceAgent; classification.reasons.push(`mode forced: ${input.forceAgent}`); }
    const agent = AGENTS[classification.agent];

    // 1. Retrieval (failures degrade gracefully to model knowledge).
    let items: ContextItem[] = [];
    // A reply inside a lesson ("B", "I don't understand", "ok") needs no database or web lookup.
    const inLessonReply = lessonActive && ["answer", "confused", "hint", "give_up", "continue"].includes(analyzeTurn(message, input.lesson).kind);
    try {
      if (!inLessonReply) items = await this.deps.retrieve(classification, message, { userId: input.userId, documentIds: input.documentIds });
    } catch (e) {
      console.warn("retrieval failed", e instanceof Error ? e.message : e);
    }

    // 2. Deterministic tools: arithmetic is never left to the LLM.
    const toolLines = classification.needsDeterministicTools || classification.task === "TRAVEL"
      ? extractCalculations(message).map((c) => `${c.expression} = ${c.result}`)
      : [];

    // Trip budgets: parsed from this message (or the latest earlier one) and computed by code, so the table always adds up.
    let trip: TripBudget | null = null;
    if (classification.task === "TRAVEL" && !input.skipTripTable) {
      const earlier = [...(input.history ?? [])].reverse().filter((h) => h.role === "user").map((h) => h.content);
      const pick = <T,>(f: (t: string) => T | null): T | null => [message, ...earlier].map(f).find((v) => v != null) ?? null;
      const days = pick(parseDays), budget = pick(parseBudgetNaira), travellers = pick(parseTravellers);
      if (days && budget) {
        try { trip = buildTripBudget({ totalNaira: budget, days, travellers: travellers ?? 1 }); } catch (e) { console.warn("trip budget skipped", e instanceof Error ? e.message : e); }
      }
      if (trip) toolLines.push(`TRIP BUDGET (final — do not recompute or restate; planning allocation in naira, not price quotes). Days: ${trip.days}. Total: ₦${trip.totalNaira.toLocaleString("en-NG")}. Daily subtotals: ${trip.dayTotals.map((v, i) => `Day ${i + 1} ₦${v.toLocaleString("en-NG")}`).join("; ")}. Emergency allowance held back: ₦${trip.emergencyNaira.toLocaleString("en-NG")}.\n${renderTripBudgetTable(trip)}`);
    }

    // A quadratic the student asked us to solve is solved EXACTLY in code and handed to the solver as fact (the tutor path does the same in its plan).
    if (classification.agent === "stem") {
      const q = findQuadratic(message);
      if (q) toolLines.push(renderQuadraticFacts(solveQuadratic(q.a, q.b, q.c, q.variable), q.variable));
    }

    // Teaching: the tutor follows a lesson plan computed by code (turn type, grading, verified practice questions, learner record).
    let plan: TeachPlan | null = null;
    if (classification.agent === "tutor" && wantsLesson(message, input.activity, lessonActive)) {
      const learner = input.userId && this.deps.learner ? await this.deps.learner.load(input.userId).catch(() => null) : null;
      const syllabusChecked = items.some((i) => (i.kind === "GEONAIJA_DATABASE" && / · Term /.test(i.label)) || i.kind === "USER_DOCUMENT");
      plan = planTurn({ message, lesson: input.lesson, learner, syllabusChecked, baseSystem: agent.system });
      toolLines.push(...plan.toolFacts);
    }

    const context = renderContext(items, toolLines);
    const history = (input.history ?? []).slice(-10).map((h) => `${h.role.toUpperCase()}: ${h.content.slice(0, 2000)}`).join("\n");
    const prompt = [history && `CONVERSATION SO FAR:\n${history}`, context && `CONTEXT:\n${context}`, `USER REQUEST:\n${message}`, plan && `TURN INSTRUCTIONS (from GeoNaija; authoritative for this reply):\n${plan.directive}`].filter(Boolean).join("\n\n");

    // 3. Generate (images are looked up in parallel and never delay or break the answer).
    const imagesPromise: Promise<ImageBlock[]> = this.deps.findImages && input.activity !== undefined
      ? this.deps.findImages(message, input.activity).catch(() => [])
      : Promise.resolve([]);
    let response: AIResponse;
    try {
      const want = input.images?.length ? (["vision"] as Capability[]) : WANTS[classification.task];
      response = await this.deps.router.generate(
        { system: plan ? plan.system : agent.system, prompt, maxOutputTokens: plan ? plan.maxTokens : maxTokensFor(classification.task, classification.complexity), images: input.images },
        agent.preferredSlots,
        { prefer: want },
      );
    } catch (e) {
      const attempts = e instanceof AIUnavailableError ? (e.attempts as { slot: number; error: string; kind?: AiErrorKind }[]) : [];
      const kinds: AiErrorKind[] = e instanceof AIUnavailableError && e.kinds.length ? e.kinds : [classifyAiError(e).kind];
      // The cause used to be thrown away here; now every attempt is logged (credentials redacted) so the real reason is visible.
      const detail = attempts.length ? attempts.map((a) => `slot${a.slot}:${a.kind ?? "?"}:${a.error}`).join(" | ") : redact(e instanceof Error ? e.message : String(e));
      console.error(`[GeoNaija SI] generation failed (${classification.task}/${agent.id}): ${detail}`);
      await this.safeLog({ userId: input.userId, task: classification.task, agent: agent.id, status: "FAILED", error: detail });
      const noConfig = e instanceof AIUnavailableError && /No AI model is configured|can read images/.test(e.message);
      const answer = noConfig ? `GeoNaija SI cannot answer right now: ${e.message}` : userFacingFailure(kinds);
      return { answer, status: "FAILED", classification, sources: [], blocks: { status: "FAILED", error: true, task: classification.task }, failure: { kinds } };
    }

    let answer = response.text;
    let status: OrchestratorStatus = response.usedFallback ? "FALLBACK_OK" : "OK";
    let ver: AnswerVerification | null = null;
    let taught: CompletedTurn | null = null;

    if (plan) {
      // Quality control (no AI call): check the draft against the teaching rules; regenerate ONCE if it breaks them.
      const check = (raw: string) => {
        const done = completeTurn(plan!, raw);
        const visible = parseHidden(raw).visible;
        const keys = done.pending?.kind === "mcq" && done.pending.options ? [done.pending.answer[0], done.pending.options["ABCDEFGH".indexOf(done.pending.answer[0])]] : done.pending?.answer ?? [];
        const issues = reviewReply({ text: visible, level: plan!.state.level, turn: plan!.turn, firstLesson: plan!.turn === "new_lesson", expectQuestion: !plan!.done, bankWillAsk: Boolean(plan!.bankQuestion), revealKeys: plan!.bankQuestion ? [] : keys });
        return { done, issues };
      };
      let r = check(response.text);
      if (r.issues.length) {
        try {
          const retry = await this.deps.router.generate(
            { system: plan.system, prompt: `${prompt}\n\nYour previous draft broke these teaching rules. Write the message again and fix every one:\n- ${r.issues.join("\n- ")}`, maxOutputTokens: plan.maxTokens },
            agent.preferredSlots,
          );
          const r2 = check(retry.text);
          if (r2.issues.length <= r.issues.length) { r = r2; response = retry; }
        } catch { /* keep the first draft */ }
      }
      taught = r.done;
      answer = stripDisclaimers(taught.answer);
    }

    // 4. Verify only where an error is costly (cost control).
    // Equations GeoNaija solved exactly in code are not sent to a second model to re-derive.
    const solvedByCode = toolLines.some((l) => l.startsWith("QUADRATIC FACTS"));
    if (!plan && !solvedByCode && classification.verify && this.deps.router.models.length > 1 && !isClarifyingReply(answer)) {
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
      // Warn only when a second check actually found a problem it could not resolve (or was genuinely unsure). If no verifier
      // could run, or its reply was unusable, the answer stands: absence of a check is not evidence of an error.
      if (ver.verdict && !ver.verified) {
        status = "UNCERTAIN";
        const why = ver.verdict.issues.slice(0, 3).map((i) => `- ${i}`).join("\n");
        answer = `⚠️ A second check ${ver.verdict.verdict === "INCORRECT" ? "found possible problems with" : "was not sure about"} part of this answer, so please double-check it against your textbook or lecturer.${why ? `\n${why}` : ""}\n\n${answer}`;
      }
    }

    answer = stripUnverifiedReferences(answer, items);
    if (trip) {
      answer += `\n\n## Budget plan (estimates)\n${renderTripBudgetTable(trip)}\n\n*These are planning allocations that add up to your budget — not quotes. Real fares, room rates and fees vary: confirm each price before you pay.*`;
    }

    if (classification.needsLiveData) {
      answer += items.some((i) => i.kind === "EXTERNAL_SOURCE")
        ? "\n\nNote: prices, opening hours, weather and security conditions change. GeoNaija read public web sources for this plan but not live booking, price or security feeds — confirm before you book."
        : "\n\nNote: prices, opening hours, weather and security conditions can change. GeoNaija did not check live sources for this plan — confirm before you book.";
    }
    if (MEDICAL.test(message)) answer += `\n\n${MEDICAL_NOTICE}`;

    await this.safeLog({
      userId: input.userId, task: classification.task, agent: agent.id, response, status,
      verified: ver?.verified, confidence: ver?.verdict?.confidence ?? null,
    });

    if (taught && input.userId && this.deps.learner && taught.events.length) {
      try { await this.deps.learner.record(input.userId, taught.events); } catch (e) { console.warn("learning record failed", e instanceof Error ? e.message : e); }
    }

    const sources = items.map(({ kind, label, page, section, url }) => ({ kind, label, page, section, url }));
    const notes: string[] = [];
    const prov = provenanceNote(classification.task, items);
    if (prov) notes.push(prov);
    if (plan?.limitationNote) notes.push(plan.limitationNote);
    if (status === "UNCERTAIN") notes.push("Not independently verified.");
    const images = await imagesPromise;
    return {
      answer,
      status,
      classification,
      sources,
      verification: ver ? { verified: ver.verified, confidence: ver.verdict?.confidence ?? null, issues: ver.verdict?.issues ?? [] } : undefined,
      model: { provider: response.provider, name: response.model },
      blocks: {
        images: images.length ? images : undefined,
        sources: sources.map((x) => ({ kind: x.kind, label: x.label, page: x.page, url: x.url })),
        notes: notes.length ? notes : undefined,
        task: classification.task,
        status,
        ...(taught ? {
          lesson: taught.lesson,
          lessonInfo: { topic: taught.lesson.topic, subject: taught.lesson.subject, level: taught.lesson.level, answered: taught.lesson.stats.asked, correct: taught.lesson.stats.correct, awaitingAnswer: Boolean(taught.lesson.pending) },
          choices: taught.choices,
          diagram: taught.diagram,
        } : {}),
      },
    };
  }

  private async safeLog(r: UsageRecord) {
    try { await this.deps.log(r); } catch (e) { console.warn("usage log failed", e instanceof Error ? e.message : e); }
  }
}
