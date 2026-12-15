import { validateModelConfigs } from "./config";

/**
 * What the server prints at start-up about the AI configuration, so Vercel's Runtime Logs say exactly what is missing instead of
 * the first visitor discovering it. Names the variables, never prints a key.
 */
export type ReportLevel = "ok" | "warn" | "error";
export interface ReportLine { level: ReportLevel; text: string }

export function aiStartupReport(env: NodeJS.ProcessEnv = process.env): { level: ReportLevel; lines: ReportLine[] } {
  let report: ReturnType<typeof validateModelConfigs>;
  try { report = validateModelConfigs(env); } catch (e) { return { level: "error", lines: [{ level: "error", text: `SI: the AI configuration could not be read (${e instanceof Error ? e.message : "unknown error"}).` }] }; }
  const usable = report.slots.filter((s) => s.hasKey);
  const lines: ReportLine[] = [];
  const errors = report.issues.filter((i) => i.level === "error");
  const warnings = report.issues.filter((i) => i.level === "warning");
  if (usable.length > 0) lines.push({ level: "ok", text: `SI ready: ${usable.map((s) => `slot ${s.slot} ${s.provider}/${s.model}`).join(", ")}.` });
  for (const i of errors) lines.push({ level: "error", text: `SI: ${i.message}` });
  for (const i of warnings) lines.push({ level: "warn", text: `SI: ${i.message}` });
  if (usable.length === 0) lines.push({ level: "error", text: "SI cannot answer until at least one model is configured. In Vercel → Settings → Environment Variables (Production) set AI_MODEL_1_PROVIDER, AI_MODEL_1_NAME and AI_MODEL_1_API_KEY (or the provider's own key), then redeploy: changes only apply to new deployments." });
  return { level: usable.length === 0 || errors.length > 0 ? "error" : warnings.length > 0 ? "warn" : "ok", lines };
}
