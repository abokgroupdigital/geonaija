import prisma from "@/lib/prisma";
import { buildSearchUrl, creditFor, parseCommonsResponse, personSearchName, pickBest, queriesFor, USER_AGENT, type Candidate } from "./commons";

export interface FetchOptions {
  stateName?: string;
  kinds?: ("BANNER" | "ATTRACTION" | "UNIVERSITY" | "GOVERNOR" | "GOVERNMENT_HOUSE")[];
  limit?: number;
  dry?: boolean;
  retryRejected?: boolean;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  delayMs?: number;
  log?: (m: string) => void;
}

/** The phrase a Government House photo's text must match. */
export const houseSearchName = (stateName: string) => (/^federal capital territory$/i.test(stateName.trim()) ? "Federal Capital Territory Administration" : "Government House");

/** Words (any one) that tie a photo to THIS state: its name and its capital's, without generic words. */
export function governmentHouseContext(state: { name: string; capital: string }): string[] {
  const generic = new Set(["state", "of", "the", "federal", "capital", "territory"]);
  const words = `${state.name} ${state.capital}`.toLowerCase().replace(/[^a-z0-9\s]/g, " ").split(/\s+/).filter((w) => w && !generic.has(w));
  return /^federal capital territory$/i.test(state.name.trim()) ? [...new Set([...words, "fct", "fcta", "abuja"])] : [...new Set(words)];
}

export interface FetchReport { proposed: number; noMatch: number; skipped: number; errors: number; lines: string[] }

export async function search(q: string, f: typeof fetch, sleep: (ms: number) => Promise<void>): Promise<Candidate[]> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await f(buildSearchUrl(q), { headers: { "user-agent": USER_AGENT, accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
    if (res.status === 429 || res.status >= 500) { await sleep(1500 * 2 ** attempt); continue; }
    if (!res.ok) throw new Error(`Commons returned ${res.status}`);
    return parseCommonsResponse(await res.json());
  }
  throw new Error("Commons is rate-limiting or unavailable; try again later");
}

/**
 * Ensures a Place row exists for every attraction/university name, then proposes a free-licence photo
 * for each place/state that has none. Proposals are saved as PENDING — a human approves them.
 */
export async function proposeImages(opts: FetchOptions = {}): Promise<FetchReport> {
  const f = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const delay = opts.delayMs ?? 400;
  const kinds = opts.kinds ?? ["BANNER", "GOVERNOR", "GOVERNMENT_HOUSE", "ATTRACTION", "UNIVERSITY"];
  const log = opts.log ?? (() => {});
  const report: FetchReport = { proposed: 0, noMatch: 0, skipped: 0, errors: 0, lines: [] };
  let budget = opts.limit ?? Infinity;

  const states = await prisma.state.findMany({ where: opts.stateName ? { name: opts.stateName } : undefined, orderBy: { name: "asc" } });
  const redo = (s: string) => s === "NONE" || (opts.retryRejected && s === "REJECTED");
  const redoGov = redo;

  const attempt = async (kind: "BANNER" | "ATTRACTION" | "UNIVERSITY" | "GOVERNOR" | "GOVERNMENT_HOUSE", name: string, state: { name: string; capital: string }, save: (c: Candidate) => Promise<void>) => {
    if (budget <= 0) return;
    budget--;
    for (const q of queriesFor(kind, name, state.name, state.capital)) {
      let cands: Candidate[];
      try { cands = await search(q, f, sleep); } catch (e) { report.errors++; const m = `✖ ${state.name} · ${name || "banner"}: ${(e as Error).message}`; report.lines.push(m); log(m); return; }
      await sleep(delay);
      const pick =
        kind === "GOVERNOR"
          // People: every distinctive name part must match (≥2), a "governor"/"minister"/"nigeria" context word is required
          // (namesakes), and a human still approves the face before it is ever shown.
          ? pickBest(cands, personSearchName(name), { allowPortrait: true, minWidth: 300, minMatch: 0.6, minTokens: 2, requireAny: ["governor", "minister", "nigeria", "nigerian", "gov"] })
          : kind === "GOVERNMENT_HOUSE"
            // A building: the title/description must say "Government House" (or the FCT Administration) AND name the state or its capital,
            // so a Government House elsewhere in the world is never proposed. A human still approves it.
            ? pickBest(cands, name, { minMatch: 0.6, requireAny: governmentHouseContext(state) })
            : pickBest(cands, kind === "BANNER" ? state.name : name, { require: kind === "BANNER" ? [state.name] : undefined });
      if (pick) {
        const m = `✔ ${state.name} · ${name || "state banner"} → ${pick.candidate.title} (${pick.candidate.license})`;
        report.lines.push(m); log(m);
        if (!opts.dry) await save(pick.candidate);
        report.proposed++;
        return;
      }
    }
    const m = `– ${state.name} · ${name || "state banner"}: no suitable free photo found (add one yourself)`;
    report.lines.push(m); log(m); report.noMatch++;
  };

  let n = 0;
  for (const s of states) {
    log(`[${++n}/${states.length}] ${s.name}`);
    if (kinds.includes("GOVERNOR") && s.governorName) {
      // Needs a photo when none yet, or when the stored one belongs to a different (previous) governor.
      const stale = s.governorPhotoFor !== null && s.governorPhotoFor !== s.governorName;
      if (redoGov(s.governorPhotoStatus) || stale) {
        await attempt("GOVERNOR", s.governorName, s, async (c) => {
          await prisma.state.update({ where: { id: s.id }, data: { governorPhotoUrl: c.thumbUrl, governorPhotoCredit: creditFor(c), governorPhotoLicense: c.license, governorPhotoSourceUrl: c.pageUrl, governorPhotoStatus: "PENDING", governorPhotoFor: s.governorName } });
        });
      } else report.skipped++;
    }
    if (kinds.includes("GOVERNMENT_HOUSE")) {
      if (redo(s.governmentHousePhotoStatus)) {
        await attempt("GOVERNMENT_HOUSE", houseSearchName(s.name), s, async (c) => {
          await prisma.state.update({ where: { id: s.id }, data: { governmentHousePhotoUrl: c.thumbUrl, governmentHousePhotoCredit: creditFor(c), governmentHousePhotoLicense: c.license, governmentHousePhotoSourceUrl: c.pageUrl, governmentHousePhotoStatus: "PENDING" } });
        });
      } else report.skipped++;
    }
    if (kinds.includes("BANNER")) {
      if (redo(s.imageStatus)) {
        await attempt("BANNER", "", s, async (c) => {
          await prisma.state.update({ where: { id: s.id }, data: { imageUrl: c.thumbUrl, imageCredit: creditFor(c), imageLicense: c.license, imageSourceUrl: c.pageUrl, imageStatus: "PENDING" } });
        });
      } else report.skipped++;
    }
    const wanted: { kind: "ATTRACTION" | "UNIVERSITY"; name: string }[] = [
      ...(kinds.includes("ATTRACTION") ? s.touristAttractions.map((name) => ({ kind: "ATTRACTION" as const, name })) : []),
      ...(kinds.includes("UNIVERSITY") ? s.notableInstitutions.map((name) => ({ kind: "UNIVERSITY" as const, name })) : []),
    ];
    for (const w of wanted) {
      const place = opts.dry
        ? (await prisma.place.findUnique({ where: { stateId_kind_name: { stateId: s.id, kind: w.kind, name: w.name } } })) ?? { id: "", imageStatus: "NONE" as const }
        : await prisma.place.upsert({ where: { stateId_kind_name: { stateId: s.id, kind: w.kind, name: w.name } }, update: {}, create: { stateId: s.id, kind: w.kind, name: w.name } });
      if (!redo(place.imageStatus)) { report.skipped++; continue; }
      await attempt(w.kind, w.name, s, async (c) => {
        await prisma.place.update({ where: { id: place.id }, data: { imageUrl: c.thumbUrl, imageCredit: creditFor(c), imageLicense: c.license, imageSourceUrl: c.pageUrl, imageStatus: "PENDING" } });
      });
    }
  }
  return report;
}

/** Festival and landmark-industry rows (created by `npm run db:enrich` or the admin) are not in the state's name lists, so they are proposed separately. */
export async function proposeExtraPlaceImages(opts: FetchOptions = {}): Promise<FetchReport> {
  const f = opts.fetchImpl ?? fetch;
  const sleep = opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
  const log = opts.log ?? (() => {});
  const report: FetchReport = { proposed: 0, noMatch: 0, skipped: 0, errors: 0, lines: [] };
  const places = await prisma.place.findMany({ where: { kind: { in: ["FESTIVAL", "INDUSTRY"] }, imageStatus: opts.retryRejected ? { in: ["NONE", "REJECTED"] } : "NONE", ...(opts.stateName ? { state: { name: opts.stateName } } : {}) }, include: { state: { select: { name: true, capital: true } } } });
  for (const pl of places) {
    let done = false;
    for (const q of queriesFor("ATTRACTION", pl.name, pl.state.name, pl.state.capital)) {
      let cands: Candidate[];
      try { cands = await search(q, f, sleep); } catch (e) { report.errors++; log(`✖ ${pl.state.name} · ${pl.name}: ${(e as Error).message}`); break; }
      await sleep(opts.delayMs ?? 400);
      const pick = pickBest(cands, pl.name);
      if (pick) {
        const m = `✔ ${pl.state.name} · ${pl.name} → ${pick.candidate.title} (${pick.candidate.license})`;
        report.lines.push(m); log(m);
        if (!opts.dry) await prisma.place.update({ where: { id: pl.id }, data: { imageUrl: pick.candidate.thumbUrl, imageCredit: creditFor(pick.candidate), imageLicense: pick.candidate.license, imageSourceUrl: pick.candidate.pageUrl, imageStatus: "PENDING" } });
        report.proposed++; done = true; break;
      }
    }
    if (!done) { report.noMatch++; log(`– ${pl.state.name} · ${pl.name}: no suitable free photo found (add one yourself)`); }
  }
  return report;
}
