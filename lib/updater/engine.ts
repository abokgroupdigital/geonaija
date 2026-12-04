import prisma from "@/lib/prisma";
import { Prisma } from "@/generated/prisma/client";
import { createRouter } from "@/lib/si";
import type { AIRouter } from "@/lib/si/router";
import { collect, CollectError, type CollectorOptions } from "./collector";
import { decideConsensus, type ConsensusOutcome } from "./consensus";
import { extractCandidates } from "./extract";
import { classifyRisk, fieldsForCategories } from "./policy";
import { applyChange, audit, toJson, toJsonReq } from "./store";
import { excerptAround, runVerifiers } from "./verify";
import { isUpdateDue, intervalMonths } from "./schedule";

export interface RunOptions {
  trigger: "SCHEDULED" | "MANUAL";
  dryRun?: boolean;
  sourceName?: string;
  stateName?: string;
  onlyField?: string;
  maxChanges?: number;
  /** Stop gracefully (status PAUSED) after this many ms so serverless time limits are respected. */
  timeBudgetMs?: number;
  /** Re-process a snapshot whose content hash was already seen (used for tests / dry runs). */
  force?: boolean;
  resumeCycleId?: string;
  router?: AIRouter;
  collectOptions?: CollectorOptions;
  actorId?: string;
}

export type ReportAction =
  | "WOULD AUTO-APPROVE" | "WOULD REQUIRE HUMAN REVIEW" | "WOULD REJECT"
  | "AUTO-APPLIED" | "QUEUED FOR HUMAN REVIEW" | "REJECTED" | "APPLY BLOCKED";

export interface ReportItem {
  changeId: string;
  entity: string;
  field: string;
  oldValue: unknown;
  proposedValue: unknown;
  source: string;
  verifiers: string;
  risk: string;
  action: ReportAction;
  reason: string;
}

export interface CycleReport {
  cycleId: string;
  status: string;
  dryRun: boolean;
  items: ReportItem[];
  sources: { name: string; outcome: string }[];
}

const STALE_RUNNING_MS = 2 * 60 * 60 * 1000;

async function log(cycleId: string, level: "INFO" | "WARN" | "ERROR", message: string) {
  await prisma.updateLog.create({ data: { cycleId, level, message: message.slice(0, 4000) } });
}

function actionFor(o: ConsensusOutcome, dryRun: boolean, applied?: boolean, blocked?: boolean): ReportAction {
  if (dryRun) return o.status === "AUTO_APPROVED" ? "WOULD AUTO-APPROVE" : o.status === "NEEDS_HUMAN_REVIEW" ? "WOULD REQUIRE HUMAN REVIEW" : "WOULD REJECT";
  if (blocked) return "APPLY BLOCKED";
  if (o.status === "AUTO_APPROVED") return applied ? "AUTO-APPLIED" : "APPLY BLOCKED";
  return o.status === "NEEDS_HUMAN_REVIEW" ? "QUEUED FOR HUMAN REVIEW" : "REJECTED";
}

export async function runUpdateCycle(opts: RunOptions): Promise<CycleReport> {
  const started = Date.now();
  const dryRun = Boolean(opts.dryRun);
  const router = opts.router ?? createRouter();
  const actor = opts.actorId ?? (opts.trigger === "SCHEDULED" ? "system:scheduler" : "system:manual");

  // Duplicate-cycle guard: one live (non-dry) cycle at a time.
  let cycle;
  if (opts.resumeCycleId) {
    cycle = await prisma.updateCycle.findUnique({ where: { id: opts.resumeCycleId } });
    if (!cycle) throw new Error("Cycle not found");
    if (cycle.status !== "PAUSED" && cycle.status !== "FAILED") throw new Error(`Cycle is ${cycle.status}; only PAUSED or FAILED cycles can be resumed`);
    cycle = await prisma.updateCycle.update({ where: { id: cycle.id }, data: { status: "RUNNING", error: null } });
  } else {
    if (!dryRun) {
      const running = await prisma.updateCycle.findFirst({ where: { dryRun: false, status: "RUNNING", createdAt: { gt: new Date(Date.now() - STALE_RUNNING_MS) } } });
      if (running) throw new Error(`Update cycle ${running.id} is already running`);
    }
    cycle = await prisma.updateCycle.create({ data: { status: "RUNNING", trigger: opts.trigger, dryRun, startedAt: new Date(), stats: { processedSources: [] } } });
    await audit(actor, dryRun ? "CYCLE_STARTED_DRY_RUN" : "CYCLE_STARTED", "UpdateCycle", cycle.id, { trigger: opts.trigger });
  }

  const prior = (cycle.stats as { processedSources?: string[] } | null)?.processedSources ?? [];
  const processed = new Set<string>(prior);
  const report: CycleReport = { cycleId: cycle.id, status: "RUNNING", dryRun, items: [], sources: [] };
  let changeBudget = opts.maxChanges ?? 200;

  try {
    const sources = await prisma.dataSource.findMany({ where: { active: true, ...(opts.sourceName ? { name: opts.sourceName } : {}) }, orderBy: { name: "asc" } });
    if (sources.length === 0) await log(cycle.id, "WARN", "No active approved sources matched. Add/activate sources in the registry.");

    for (const source of sources) {
      if (processed.has(source.id)) continue;
      const fresh = await prisma.updateCycle.findUnique({ where: { id: cycle.id }, select: { status: true } });
      if (fresh?.status === "CANCELLED") { report.status = "CANCELLED"; await log(cycle.id, "WARN", "Cycle cancelled"); return report; }
      if (fresh?.status === "PAUSED" || (opts.timeBudgetMs && Date.now() - started > opts.timeBudgetMs)) {
        await prisma.updateCycle.update({ where: { id: cycle.id }, data: { status: "PAUSED", stats: { processedSources: [...processed] } } });
        await log(cycle.id, "INFO", "Cycle paused; resume to continue with remaining sources");
        report.status = "PAUSED";
        return report;
      }

      // 1. Collect (never bypasses auth/CAPTCHA/robots; failures are logged and skipped).
      let doc;
      await prisma.dataSource.update({ where: { id: source.id }, data: { lastCheckedAt: new Date() } });
      try {
        doc = await collect(source.url, opts.collectOptions);
      } catch (e) {
        const kind = e instanceof CollectError ? e.kind : "NETWORK";
        await log(cycle.id, "ERROR", `Source "${source.name}" failed (${kind}): ${e instanceof Error ? e.message : e}`);
        report.sources.push({ name: source.name, outcome: `FAILED (${kind})` });
        processed.add(source.id);
        continue;
      }
      await prisma.dataSource.update({ where: { id: source.id }, data: { lastSuccessAt: new Date() } });

      // 2. Change detection by content hash.
      const existing = await prisma.sourceSnapshot.findUnique({ where: { sourceId_contentHash: { sourceId: source.id, contentHash: doc.contentHash } } });
      if (existing && !opts.force) {
        await log(cycle.id, "INFO", `Source "${source.name}" unchanged since ${existing.fetchedAt.toISOString()}; skipped`);
        report.sources.push({ name: source.name, outcome: "UNCHANGED" });
        processed.add(source.id);
        continue;
      }
      const snapshot = existing ?? (await prisma.sourceSnapshot.create({ data: { sourceId: source.id, url: doc.url, title: doc.title, contentHash: doc.contentHash, content: doc.text, httpStatus: doc.httpStatus } }));

      // 3. Extract candidate facts (validated against policy + verbatim evidence).
      const allowed = fieldsForCategories("State", source.allowedCategories).filter((f) => !opts.onlyField || f === opts.onlyField);
      if (allowed.length === 0) { await log(cycle.id, "WARN", `Source "${source.name}" has no allowed categories that map to updatable fields`); report.sources.push({ name: source.name, outcome: "NO ALLOWED FIELDS" }); processed.add(source.id); continue; }
      const states = await prisma.state.findMany({ where: opts.stateName ? { name: opts.stateName } : undefined });
      const extraction = await extractCandidates(router, { text: doc.text, states: states as never, allowedFields: allowed, sourceName: source.name, sourceUrl: source.url }).catch(async (e) => {
        await log(cycle.id, "ERROR", `Extraction failed for "${source.name}": ${e instanceof Error ? e.message : e}`);
        return null;
      });
      if (!extraction) { report.sources.push({ name: source.name, outcome: "EXTRACTION FAILED" }); processed.add(source.id); continue; }
      await log(cycle.id, "INFO", `Source "${source.name}": ${extraction.accepted.length} candidate(s), ${extraction.skipped.length} skipped`);

      // 4. Propose → verify (3 independent models) → consensus → (apply).
      for (const cand of extraction.accepted) {
        if (changeBudget-- <= 0) break;
        const sensitivity = classifyRisk(cand.entityType, cand.field);
        const change = await prisma.proposedChange.create({
          data: {
            cycleId: cycle.id, snapshotId: snapshot.id, entityType: cand.entityType, entityId: cand.entityId, field: cand.field,
            oldValue: toJson(cand.oldValue), proposedValue: toJsonReq(cand.proposedValue),
            evidence: cand.quote, sourceUrls: [source.url], sensitivity, status: "PENDING_VERIFICATION",
          },
        });

        const runs = await runVerifiers(router, {
          entityType: cand.entityType, entityName: cand.entityName, field: cand.field, oldValue: cand.oldValue, proposedValue: cand.proposedValue,
          quote: cand.quote, excerpt: excerptAround(doc.text, cand.quote),
          source: { name: source.name, url: source.url, authority: source.authority, reliability: source.reliability, fetchedAt: snapshot.fetchedAt.toISOString() },
        });
        await prisma.verificationResult.createMany({
          data: runs.filter((r) => r.output).map((r) => ({
            changeId: change.id, verifierIndex: r.slot, provider: r.provider ?? "?", model: r.model ?? "?",
            decision: r.output!.decision, confidence: r.output!.confidence, reason: r.output!.reason, evidenceSupported: r.output!.evidence_supported,
            sourceQuality: r.output!.source_quality, contradictionDetected: r.output!.contradiction_detected, needsHumanReview: r.output!.needs_human_review,
          })),
        });
        for (const r of runs.filter((x) => !x.output)) await log(cycle.id, "WARN", `Verifier ${r.slot} gave no valid result for change ${change.id}: ${r.error}`);

        const outcome = decideConsensus({ results: runs.map((r) => r.output), sensitivity, evidenceQuoteFound: true, sourceReliability: source.reliability });

        let applied: boolean | undefined;
        let blocked = false;
        let status: Prisma.ProposedChangeUpdateInput["status"];
        if (dryRun) status = "DRY_RUN";
        else if (outcome.status === "AUTO_APPROVED") status = "AUTO_APPROVED";
        else status = outcome.status === "NEEDS_HUMAN_REVIEW" ? "NEEDS_HUMAN_REVIEW" : "REJECTED";

        await prisma.proposedChange.update({ where: { id: change.id }, data: { status, confidence: outcome.confidence, consensus: outcome.label, decisionReason: dryRun ? `WOULD ${outcome.status}: ${outcome.reason}` : outcome.reason } });

        if (!dryRun && outcome.status === "AUTO_APPROVED") {
          const r = await applyChange(change.id, actor, "system:auto-consensus").catch((e) => ({ applied: false as const, reason: String(e) }));
          applied = r.applied;
          blocked = !r.applied;
          if (!r.applied) await log(cycle.id, "WARN", `Auto-apply blocked for ${change.id}: ${r.reason}`);
        }

        report.items.push({
          changeId: change.id, entity: cand.entityName, field: cand.field, oldValue: cand.oldValue, proposedValue: cand.proposedValue,
          source: source.name, verifiers: outcome.label, risk: sensitivity, action: actionFor(outcome, dryRun, applied, blocked), reason: outcome.reason,
        });
      }

      report.sources.push({ name: source.name, outcome: "PROCESSED" });
      processed.add(source.id);
      await prisma.updateCycle.update({ where: { id: cycle.id }, data: { stats: { processedSources: [...processed] } } });
    }

    const stats = { processedSources: [...processed], changes: report.items.length, sources: report.sources };
    // A cycle that could not do any work must NOT count as completed: the scheduler waits a full interval (6 months) after a
    // COMPLETED cycle, so an AI outage / rate limit, an unreachable source list or an empty registry would silently skip a
    // whole period. FAILED cycles are simply retried by the next weekly cron check.
    const COULD_NOT_WORK = (o: string) => o.startsWith("FAILED") || o === "EXTRACTION FAILED" || o === "NO ALLOWED FIELDS";
    const noSources = report.sources.length === 0;
    const allFailed = !noSources && report.sources.every((s) => COULD_NOT_WORK(s.outcome));
    const failure = noSources ? "No active approved sources: activate at least one in /admin/sources" : allFailed ? "No source could be processed (fetch failed, AI extraction failed, or no updatable fields); will retry at the next check" : null;
    const unproductive = Boolean(failure);
    await prisma.updateCycle.update({ where: { id: cycle.id }, data: { status: unproductive ? "FAILED" : "COMPLETED", finishedAt: new Date(), stats: stats as Prisma.InputJsonValue, error: failure } });
    if (failure) await log(cycle.id, "WARN", failure);
    report.status = unproductive ? "FAILED" : "COMPLETED";
    await audit(actor, "CYCLE_FINISHED", "UpdateCycle", cycle.id, { status: report.status, changes: report.items.length });
    return report;
  } catch (e) {
    await prisma.updateCycle.update({ where: { id: cycle.id }, data: { status: "FAILED", finishedAt: new Date(), error: e instanceof Error ? e.message : String(e) } });
    await log(cycle.id, "ERROR", `Cycle failed: ${e instanceof Error ? e.message : e}`);
    throw e;
  }
}

export async function pauseCycle(id: string, actor: string) {
  const r = await prisma.updateCycle.updateMany({ where: { id, status: "RUNNING" }, data: { status: "PAUSED" } });
  await audit(actor, "CYCLE_PAUSED", "UpdateCycle", id);
  return r.count > 0;
}
export async function cancelCycle(id: string, actor: string) {
  const r = await prisma.updateCycle.updateMany({ where: { id, status: { in: ["RUNNING", "PAUSED", "PENDING"] } }, data: { status: "CANCELLED", finishedAt: new Date() } });
  await audit(actor, "CYCLE_CANCELLED", "UpdateCycle", id);
  return r.count > 0;
}

/** Scheduler entry point: resumes a paused scheduled cycle, otherwise starts one only if the interval has elapsed. */
export async function runScheduledIfDue(opts: { now?: Date; timeBudgetMs?: number; router?: AIRouter; collectOptions?: CollectorOptions } = {}) {
  const now = opts.now ?? new Date();
  const paused = await prisma.updateCycle.findFirst({ where: { dryRun: false, status: "PAUSED", trigger: "SCHEDULED" }, orderBy: { createdAt: "desc" } });
  if (paused) return { started: true as const, report: await runUpdateCycle({ trigger: "SCHEDULED", resumeCycleId: paused.id, timeBudgetMs: opts.timeBudgetMs, router: opts.router, collectOptions: opts.collectOptions }) };

  const last = await prisma.updateCycle.findFirst({ where: { dryRun: false, trigger: "SCHEDULED", status: "COMPLETED" }, orderBy: { finishedAt: "desc" } });
  const months = intervalMonths();
  if (!isUpdateDue(last?.finishedAt ?? null, now, months)) return { started: false as const, reason: `Not due: last completed ${last?.finishedAt?.toISOString()}, interval ${months} months` };
  return { started: true as const, report: await runUpdateCycle({ trigger: "SCHEDULED", timeBudgetMs: opts.timeBudgetMs, router: opts.router, collectOptions: opts.collectOptions }) };
}
