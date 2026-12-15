import type { StateRecord } from "@/lib/state-profile";
import { formatCreated, stateDisplayName } from "@/lib/state-profile";
import { isFct } from "@/lib/state-facts";

/**
 * Everything the state profile says about places (LGAs, neighbours, towns), its FAQ, references, SEO text and structured data.
 * One code path serves all 37 profiles: nothing here is written for a particular state, and every sentence is built from the
 * state's own record, so a profile with no data for a section simply has no such section (or question) instead of invented text.
 */

/** The year printed in page titles. Change it only when the content has actually been reviewed for that year. */
export const CONTENT_YEAR = 2026;

export interface LgaRow { name: string; headquarters: string | null; note: string | null; href?: string | null }
export interface FaqItem { question: string; answer: string }
export interface RefItem { label: string; publisher: string | null; url: string | null; accessedOn: string | Date | null }

export interface GeoRecord extends StateRecord {
  lgas?: { name: string; headquarters: string | null; note: string | null; isPublished: boolean; sortOrder: number }[];
  faqs?: { question: string; answer: string; isPublished: boolean; sortOrder: number }[];
  references?: { label: string; publisher: string | null; url: string | null; accessedOn: string | Date | null; sortOrder: number }[];
}

export function areaTerms(stateName: string) {
  const fct = isFct(stateName);
  return fct
    ? { one: "Area Council", many: "Area Councils", short: "Area Councils", full: "Area Councils" }
    : { one: "Local Government Area", many: "Local Government Areas", short: "LGAs", full: "Local Government Areas (LGAs)" };
}

export function publishedLgas(s: GeoRecord): LgaRow[] {
  return (s.lgas ?? []).filter((l) => l.isPublished).sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name))
    .map((l) => ({ name: l.name, headquarters: l.headquarters, note: l.note }));
}

export const hasHeadquarters = (rows: LgaRow[]) => rows.some((r) => !!r.headquarters);

/** "A", "A and B", "A, B and C" */
export function joinList(items: string[], conj = "and"): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} ${conj} ${items[items.length - 1]}`;
}

/** The neighbour's profile link name is the database name, so it is also what the URL uses. */
export const neighbourName = (n: string) => (isFct(n) ? "Federal Capital Territory" : n);

export function lgaTotal(s: GeoRecord): number | null {
  const rows = publishedLgas(s);
  return s.lgaCount ?? (rows.length > 0 ? rows.length : null);
}

// ── Population / land area: what the number is, for which year, from where ──

export function populationLabel(basis?: string | null): string {
  return basis === "CENSUS" ? "census count" : basis === "PROJECTION" ? "projection" : basis === "ESTIMATE" ? "estimate" : "figure";
}

/** One short line saying what the population number is. Empty provenance is said plainly, never dressed up as a current count. */
export function populationNote(s: Pick<StateRecord, "populationYear" | "populationBasis" | "populationSource" | "populationVerifiedAt">): string {
  if (!s.populationBasis || !s.populationYear) return "Reference year and source being confirmed";
  const kind = s.populationBasis === "CENSUS" ? "census" : s.populationBasis === "PROJECTION" ? "projection" : "estimate";
  const who = s.populationSource ? ` · ${s.populationSource.split(",")[0]}` : "";
  const checked = s.populationVerifiedAt ? ` · checked ${fmtMonthYear(s.populationVerifiedAt)}` : "";
  return `${s.populationYear} ${kind}${who}${checked}`;
}

export function landAreaNote(s: Pick<StateRecord, "landAreaSource" | "landAreaVerifiedAt">): string {
  if (!s.landAreaSource) return "Source being confirmed";
  const checked = s.landAreaVerifiedAt ? ` · checked ${fmtMonthYear(s.landAreaVerifiedAt)}` : "";
  return `${s.landAreaSource.split(/[.;]/)[0]}${checked}`;
}

function fmtMonthYear(d: string | Date): string {
  const dt = new Date(d);
  return Number.isNaN(dt.getTime()) ? "" : dt.toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}

// ── SEO text ──

/**
 * Title and description for a state page. For Nasarawa these are exactly:
 *   "List of 13 LGAs in Nasarawa State, Capitals & Major Towns (2026)"
 *   "Full list of the 13 Local Government Areas in Nasarawa State, their headquarters, major towns, neighbouring states and frequently asked questions."
 * A state only gets the "headquarters" / "major towns" wording when it actually has that data, so a title never promises more than the page holds.
 */
export function buildStateSeo(s: GeoRecord): { title: string; description: string } {
  const name = stateDisplayName(s.name);
  const t = areaTerms(s.name);
  const n = lgaTotal(s);
  const rows = publishedLgas(s);
  const hq = hasHeadquarters(rows);
  const towns = (s.majorTowns ?? []).length > 0;
  const neighbours = (s.neighbouringStates ?? []).length > 0;

  if (!n || rows.length === 0) {
    return {
      title: `${name}: Capital, Governor, Population & Facts (${CONTENT_YEAR})`,
      description: `${name} profile: capital ${s.capital}${s.governorName ? `, governor ${s.governorName}` : ""}, population, land area, history, economy, tourism and education.`.slice(0, 200),
    };
  }
  const fct = isFct(s.name);
  const nameInTitle = fct ? "the Federal Capital Territory (FCT)" : name;
  const tail = hq || towns ? (hq && towns ? "Capitals & Major Towns" : hq ? "Capitals" : "Major Towns") : neighbours ? "Neighbouring States" : "Facts";
  const title = `List of ${n} ${t.short} in ${nameInTitle}, ${tail} (${CONTENT_YEAR})`;
  const parts = [hq ? "their headquarters" : "", towns ? "major towns" : "", neighbours ? "neighbouring states" : "", "frequently asked questions"].filter(Boolean);
  const description = `Full list of the ${n} ${t.many} in ${fct ? "the Federal Capital Territory" : name}, ${joinList(parts)}.`;
  return { title, description };
}

// ── FAQ ──

const DAY_FIRST = /^\d{1,2} [A-Za-z]+ \d{4}$/;
const norm = (q: string) => q.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Questions answered from the state's own record. A question is left out when the record has nothing to answer it with. */
export function generatedFaqs(s: GeoRecord): FaqItem[] {
  const name = stateDisplayName(s.name);
  const fct = isFct(s.name);
  const t = areaTerms(s.name);
  const out: FaqItem[] = [];
  const attractions = [...new Set(s.touristAttractions ?? [])];
  const crops = s.mainCrops ?? [];
  const resourceNames = (s.resources ?? []).map((r) => r.name);
  const rows = publishedLgas(s);
  const n = lgaTotal(s);

  // 1. Known for
  const slogan = s.slogan?.trim();
  const known: string[] = [];
  if (slogan) known.push(`${name} is nicknamed “${slogan}”.`);
  const sectors = (s.keySectors ?? []).filter((k) => !slogan || !k.toLowerCase().includes(slogan.toLowerCase()));
  if (resourceNames.length) known.push(`Its natural resources include ${joinList(resourceNames.map((r) => r.charAt(0).toLowerCase() + r.slice(1)))}.`);
  if (sectors.length) known.push(`Key economic sectors include ${joinList(sectors.map((k) => k.charAt(0).toLowerCase() + k.slice(1)))}.`);
  if (attractions.length) known.push(`Well-known attractions include ${joinList(attractions.slice(0, 3))}.`);
  if (known.length) out.push({ question: `What is ${name} known for?`, answer: known.join(" ") });

  // 2. How many LGAs
  if (n) {
    const list = rows.length > 0 && rows.length <= 20 ? ` They are ${joinList(rows.map((r) => r.name))}.` : rows.length > 20 ? ` The full list is in the table on this page.` : "";
    out.push({ question: `How many ${t.many} are in ${fct ? "the Federal Capital Territory (FCT)" : name}?`, answer: `${fct ? "The FCT" : name} has ${n} ${t.many}${fct ? "" : ` (${t.short})`}.${list}${fct ? " The FCT is administered through Area Councils; it is not a state and has no local government areas in the way states do." : ""}` });
  }

  // 3. Capital
  out.push({ question: `What is the capital of ${fct ? "the Federal Capital Territory (FCT)" : name}?`, answer: `The capital of ${fct ? "the FCT" : name} is ${s.capital}.` });

  // 4. Created
  const created = formatCreated(s.dateCreated);
  if (created) out.push({ question: `When was ${fct ? "the Federal Capital Territory" : name} created?`, answer: `${fct ? "The Federal Capital Territory" : name} was created ${DAY_FIRST.test(created) ? "on" : "in"} ${created}.` });

  // 5. Governor
  if (s.governorName) {
    const full = [s.governorTitle?.trim(), s.governorName].filter(Boolean).join(" ");
    const since = s.governorAssumedOffice ? new Date(s.governorAssumedOffice).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }) : null;
    const party = s.governorParty ? ` (${s.governorParty})` : "";
    out.push(fct
      ? { question: "Who administers the Federal Capital Territory?", answer: `The FCT is administered by a Minister appointed by the President of Nigeria. GeoNaija lists ${full}${party} as the Minister${since ? `, in office since ${since}` : ""}. Appointments can change, so check an official government source for the latest.` }
      : { question: `Who is the governor of ${name}?`, answer: `The governor of ${name} is ${full}${party}${since ? `, who took office on ${since}` : ""}. Office-holders change after elections, so check the state government's official website for the latest.` });
  }

  // 6. Neighbours
  const nb = (s.neighbouringStates ?? []).map(neighbourName);
  if (nb.length) out.push({ question: `Which states share boundaries with ${fct ? "the Federal Capital Territory" : name}?`, answer: `${fct ? "The FCT" : name} shares boundaries with ${joinList(nb)}.` });

  // 7. Agriculture
  if (crops.length) out.push({ question: `What are the major agricultural products of ${fct ? "the Federal Capital Territory" : name}?`, answer: `Major crops include ${joinList(crops.map((c) => c.toLowerCase()))}.${s.agricultureOverview ? ` ${s.agricultureOverview}` : ""}` });

  // 8. Tourism
  if (attractions.length) out.push({ question: `What are the major tourist attractions in ${fct ? "the Federal Capital Territory" : name}?`, answer: `Major attractions include ${joinList(attractions)}.${s.tourismOverview ? ` ${s.tourismOverview}` : ""}` });

  return out;
}

/** Generated questions, with editor-written ones layered on top: the same question (ignoring case and punctuation) replaces the generated answer; others are added after. */
export function buildFaqs(s: GeoRecord): FaqItem[] {
  const custom = (s.faqs ?? []).filter((f) => f.isPublished).sort((a, b) => a.sortOrder - b.sortOrder);
  const byKey = new Map(custom.map((f) => [norm(f.question), f]));
  const used = new Set<string>();
  const merged = generatedFaqs(s).map((g) => {
    const c = byKey.get(norm(g.question));
    if (c) { used.add(norm(c.question)); return { question: c.question, answer: c.answer }; }
    return g;
  });
  for (const c of custom) if (!used.has(norm(c.question))) merged.push({ question: c.question, answer: c.answer });
  return merged;
}

// ── References ──

/** Sources that apply to every profile. State-specific ones are added in Admin → State data. */
export function standardReferences(s: Pick<StateRecord, "name">): RefItem[] {
  const t = areaTerms(s.name);
  return [
    { label: `Constitution of the Federal Republic of Nigeria 1999 (as amended), First Schedule: ${isFct(s.name) ? "the Federal Capital Territory and its Area Councils" : `the states and their ${t.many}`}`, publisher: "Federal Republic of Nigeria", url: null, accessedOn: null },
    { label: "2006 Population and Housing Census of the Federal Republic of Nigeria", publisher: "National Population Commission", url: "https://nationalpopulation.gov.ng", accessedOn: null },
  ];
}

export function allReferences(s: GeoRecord): RefItem[] {
  const own = [...(s.references ?? [])].sort((a, b) => a.sortOrder - b.sortOrder).map((r) => ({ label: r.label, publisher: r.publisher, url: r.url, accessedOn: r.accessedOn }));
  const seen = new Set(own.map((r) => norm(r.label)));
  return [...own, ...standardReferences(s).filter((r) => !seen.has(norm(r.label)))];
}

// ── Structured data ──

export function stateUrl(origin: string, name: string) { return `${origin}/states/${encodeURIComponent(name)}`; }

/** Breadcrumbs, the state as a place, and the FAQ. The FAQ block is the very list rendered on the page, so the two cannot disagree. */
export function buildJsonLd(s: GeoRecord, origin: string, faqs: FaqItem[]) {
  const name = stateDisplayName(s.name);
  const url = stateUrl(origin, s.name);
  const graph: Record<string, unknown>[] = [
    { "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${origin}/` },
      { "@type": "ListItem", position: 2, name: "States", item: `${origin}/states` },
      { "@type": "ListItem", position: 3, name, item: url },
    ] },
    { "@type": "AdministrativeArea", "@id": `${url}#place`, name, url, containedInPlace: { "@type": "Country", name: "Nigeria" } },
  ];
  if (faqs.length > 0) graph.push({ "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.question, acceptedAnswer: { "@type": "Answer", text: f.answer } })) });
  return { "@context": "https://schema.org", "@graph": graph };
}
