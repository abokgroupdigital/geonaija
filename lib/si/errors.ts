/**
 * Provider-error classification. The old code treated every failure the same and then hid it behind one generic
 * sentence, so a rate limit, a bad key and a typo'd model name were indistinguishable. Here each failure gets a kind,
 * a retry decision and a user-safe explanation. Pure and unit-tested; never includes credentials.
 */
export type AiErrorKind = "rate_limit" | "timeout" | "overloaded" | "network" | "auth" | "model_not_found" | "too_large" | "bad_request" | "unknown";

export interface ClassifiedError {
  kind: AiErrorKind;
  /** Worth retrying the SAME model once after a short pause (transient)? */
  retryable: boolean;
  /** Worth trying a DIFFERENT model? (Almost always yes: a different provider may be fine.) */
  tryNext: boolean;
  /** Safe to log / show an operator: credentials removed, truncated. */
  detail: string;
}

/** Removes anything that looks like an API key or bearer token, and URL query strings (which can carry ?key=). */
export function redact(text: string): string {
  return text
    .replace(/(bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, "$1[redacted]")
    .replace(/\b(sk|gsk|xai|rk|pk|AIza|ya29)[-_A-Za-z0-9]{10,}/g, "[redacted]")
    .replace(/([?&](?:key|api_key|apikey|token|access_token)=)[^&\s"']+/gi, "$1[redacted]")
    .replace(/(api[-_ ]?key["']?\s*[:=]\s*["']?)[^\s"',}]{6,}/gi, "$1[redacted]")
    .slice(0, 600);
}

function statusOf(e: unknown): number | undefined {
  const o = e as { statusCode?: number; status?: number; cause?: { statusCode?: number; status?: number } } | null;
  return o?.statusCode ?? o?.status ?? o?.cause?.statusCode ?? o?.cause?.status;
}

export function classifyAiError(e: unknown): ClassifiedError {
  const raw = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
  const detail = redact(raw);
  const status = statusOf(e);
  const t = raw.toLowerCase();
  const done = (kind: AiErrorKind, retryable: boolean, tryNext = true): ClassifiedError => ({ kind, retryable, tryNext, detail });

  if (status === 429 || /rate.?limit|too many requests|quota|resource.?exhausted|tokens per (minute|day)|\btpm\b|\brpm\b/.test(t)) return done("rate_limit", true);
  if (status === 401 || status === 403 || /api key|apikey|unauthori[sz]ed|invalid.*(key|credential)|permission denied|authentication/.test(t)) return done("auth", false);
  if (status === 404 || /model.*(not found|does not exist|unavailable|decommission|deprecated)|no such model|not_found/.test(t)) return done("model_not_found", false);
  if (status === 413 || /request too large|context (length|window)|maximum context|too many tokens|payload too large/.test(t)) return done("too_large", false);
  if (status === 400 || status === 422) return done("bad_request", false);
  if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError") || /timed? ?out|timeout|aborted/.test(t)) return done("timeout", true);
  if (status === 503 || status === 529 || /overload|capacity|unavailable|high demand/.test(t)) return done("overloaded", true);
  if ((status !== undefined && status >= 500) || /econnreset|econnrefused|enotfound|etimedout|fetch failed|network|socket|eai_again/.test(t)) return done("network", true);
  return done("unknown", false);
}

const HEADLINE: Record<AiErrorKind, string> = {
  rate_limit: "the AI providers are busy right now (rate limit reached)",
  timeout: "the AI providers took too long to respond",
  overloaded: "the AI providers are overloaded",
  network: "the AI providers could not be reached",
  auth: "an AI provider rejected its credentials (this is a configuration problem)",
  model_not_found: "a configured AI model name is not available (this is a configuration problem)",
  too_large: "the request was too large for the configured AI models",
  bad_request: "an AI provider rejected the request",
  unknown: "the AI providers returned an unexpected error",
};

/** The text a learner sees. Keeps the phrase "temporarily unavailable" (the UI and tests rely on it) but now says why. */
export function userFacingFailure(kinds: AiErrorKind[]): string {
  const pick = (["rate_limit", "overloaded", "timeout", "network", "too_large"] as AiErrorKind[]).find((k) => kinds.includes(k));
  if (pick) return `GeoNaija SI is temporarily unavailable: ${HEADLINE[pick]}. Your message was kept — please try again in a minute.`;
  if (kinds.includes("auth") || kinds.includes("model_not_found")) {
    const k = kinds.includes("auth") ? "auth" : "model_not_found";
    return `GeoNaija SI is temporarily unavailable: ${HEADLINE[k]}. The error has been recorded for the site administrator; please try again later.`;
  }
  return `GeoNaija SI is temporarily unavailable: ${HEADLINE[kinds[0] ?? "unknown"]}. Please try again in a moment.`;
}
