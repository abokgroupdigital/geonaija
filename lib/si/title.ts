/** Deterministic conversation titles — no model call, so naming a chat never costs money or fails. */
const LEAD = /^(please\s+|kindly\s+|can you\s+|could you\s+|i (?:want|need|would like) (?:you )?to\s+|help me\s+(?:to\s+)?|i'?d like (?:you )?to\s+)+/i;
const VERB = /^(explain|describe|tell me about|teach me|what is|what are|what's|who is|how (?:does|do|to)|why (?:does|do|is)|give me|show me|write|plan|create|make|prepare|analy[sz]e)\s+/i;

export function titleFromMessage(message: string, max = 60): string {
  let t = message.replace(/\s+/g, " ").trim();
  const trip = /\b(\w+)[- ]day\s+(?:trip|tour|itinerary)\b.*?\b(?:around|in|to|of)\s+([A-Z][\w' -]{2,30}?)(?:\s+(?:State|with|for|on|under|using)\b|[.,?!]|$)/i.exec(t);
  if (trip) return clip(`${cap(trip[1])}-Day ${cap(trip[2].trim())} Trip`, max);
  t = t.replace(LEAD, "").replace(/[?!.]+$/, "");
  const noVerb = t.replace(VERB, "").trim();
  if (noVerb.length >= 8) t = noVerb;
  if (!t) return "New conversation";
  return clip(cap(t), max);
}

function cap(s: string) { return s ? s[0].toUpperCase() + s.slice(1) : s; }
function clip(s: string, max: number) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(" ");
  return `${(sp > max * 0.6 ? cut.slice(0, sp) : cut).trimEnd()}…`;
}

export function cleanTitle(raw: string): string | null {
  const t = raw.replace(/[\u0000-\u001f\u007f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);
  return t.length >= 1 ? t : null;
}
