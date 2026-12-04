import prisma from "@/lib/prisma";
import type { Classification, ContextItem } from "@/lib/si/types";
import { rankHybrid } from "./rank";
import { embedQuery } from "./embeddings";
import { searchExternal, topicTokens } from "@/lib/si/search";

let stateNames: { id: string; name: string }[] | null = null;
let stateNamesAt = 0;

async function getStateNames() {
  if (!stateNames || Date.now() - stateNamesAt > 10 * 60_000) {
    stateNames = await prisma.state.findMany({ select: { id: true, name: true } });
    stateNamesAt = Date.now();
  }
  return stateNames;
}

/** Pure helper (unit-tested): which state names does a message mention? */
export function findMentionedStates<T extends { name: string }>(message: string, states: T[]): T[] {
  const t = ` ${message.toLowerCase().replace(/[^a-z\s]/g, " ")} `;
  return states.filter((s) => {
    const n = s.name.toLowerCase().replace(/[^a-z\s]/g, "").trim();
    if (n === "fct" ) return /\bfct\b|\babuja\b/.test(t);
    return t.includes(` ${n} `);
  });
}

export async function retrieveGeoNaija(message: string, limit = 3): Promise<ContextItem[]> {
  const mentioned = findMentionedStates(message, await getStateNames()).slice(0, limit);
  if (mentioned.length === 0) return [];
  const states = await prisma.state.findMany({
    where: { id: { in: mentioned.map((s) => s.id) } },
    include: { resources: { select: { name: true, type: true, description: true } } },
  });
  return states.map((s) => ({
    kind: "GEONAIJA_DATABASE" as const,
    label: `${s.name} State`,
    text: [
      `Capital: ${s.capital}. Zone: ${s.geopoliticalZone}. Created: ${s.dateCreated}.`,
      `Population: ${s.population} (record value; may be a census figure). Land area: ${s.landAreaKm2} km².`,
      s.governorName ? `Governor: ${s.governorName}.` : "",
      s.tourismOverview ? `Tourism: ${s.tourismOverview}` : "",
      s.touristAttractions.length ? `Attractions: ${s.touristAttractions.join(", ")}.` : "",
      s.mainCrops.length ? `Main crops: ${s.mainCrops.join(", ")}.` : "",
      s.keySectors.length ? `Key sectors: ${s.keySectors.join(", ")}.` : "",
      s.resources.length ? `Resources: ${s.resources.map((r) => r.name).join(", ")}.` : "",
      `Record last updated: ${s.updatedAt.toISOString().slice(0, 10)}.`,
    ].filter(Boolean).join(" "),
  }));
}

export async function retrieveCurriculum(message: string, limit = 4): Promise<ContextItem[]> {
  const topics = await prisma.curriculumTopic.findMany({ take: 400 });
  const ranked = rankHybrid(message, topics.map((t) => ({ id: t.id, content: `${t.subject} ${t.title} ${t.content}` })), undefined, limit);
  const byId = new Map(topics.map((t) => [t.id, t]));
  return ranked.map((r) => {
    const t = byId.get(r.doc.id)!;
    return {
      kind: "GEONAIJA_DATABASE" as const,
      label: `${t.subject} · ${t.level} · Term ${t.term} Week ${t.week}: ${t.title}`,
      text: `${t.content} (Source: ${t.source})`,
      score: r.score,
    };
  });
}

/** Only the owner's documents are ever searched — privacy boundary is enforced in the query. */
export async function retrieveUserDocuments(message: string, ownerId: string, documentIds?: string[], limit = 5): Promise<ContextItem[]> {
  const chunks = await prisma.documentChunk.findMany({
    where: { document: { ownerId, ...(documentIds?.length ? { id: { in: documentIds } } : {}) } },
    include: { document: { select: { title: true } } },
    take: 2000,
  });
  if (chunks.length === 0) return [];
  const qEmb = await embedQuery(message);
  const ranked = rankHybrid(message, chunks.map((c) => ({ id: c.id, content: c.content, embedding: c.embedding })), qEmb ?? undefined, limit);
  const byId = new Map(chunks.map((c) => [c.id, c]));
  return ranked.map((r) => {
    const c = byId.get(r.doc.id)!;
    return {
      kind: "USER_DOCUMENT" as const,
      label: c.document.title,
      text: c.content,
      page: c.page ?? undefined,
      section: c.section ?? undefined,
      score: r.score,
    };
  });
}

/** Tasks that benefit from sources beyond GeoNaija's own database. */
const EXTERNAL_TASKS = new Set(["TRAVEL", "GEONAIJA_KNOWLEDGE", "GENERAL_QA", "RESEARCH", "TUTORING", "EXAM_PREPARATION", "PROJECT_DESIGN"]);

/** Pure helper (unit-tested): the web queries worth running for a message. Trips are searched by destination, not by the whole prompt. */
export function externalQueries(c: Pick<Classification, "task">, message: string, stateNames: string[] = []): string[] {
  const text = message.replace(/\s+/g, " ").trim();
  if (text.length < 12) return []; // greetings and one-word replies are not worth a web lookup
  if (c.task === "TRAVEL") {
    const dest = findMentionedStates(text, stateNames.map((name) => ({ name })))[0]?.name;
    if (dest) {
      const place = dest.toLowerCase() === "fct" ? "Abuja Federal Capital Territory" : `${dest} State`;
      return [`${place} Nigeria tourist attractions`, `${place} Nigeria travel guide hotels how to get there`];
    }
  }
  // A request about the task itself ("help me write a proposal, ask me my topic") has nothing to look up.
  return topicTokens(text).length ? [text.slice(0, 180)] : [];
}

export async function buildContext(
  c: Classification,
  message: string,
  opts: { userId?: string | null; documentIds?: string[] },
): Promise<ContextItem[]> {
  const external = EXTERNAL_TASKS.has(c.task);
  if (!c.needsRetrieval && !external) return [];
  const jobs: Promise<ContextItem[]>[] = [];
  if (["GEONAIJA_KNOWLEDGE", "TRAVEL", "GENERAL_QA"].includes(c.task)) jobs.push(retrieveGeoNaija(message));
  if (["EXAM_PREPARATION", "TUTORING"].includes(c.task)) jobs.push(retrieveCurriculum(message));
  if (opts.userId && (opts.documentIds?.length || c.task === "DOCUMENT_ANALYSIS" || c.task === "RESEARCH" || c.task === "PROJECT_DESIGN")) {
    jobs.push(retrieveUserDocuments(message, opts.userId, opts.documentIds));
  }
  if (external) {
    jobs.push((async () => {
      // State names come from the database when it is up; the built-in list keeps destination detection working when it is not.
      const names = await getStateNames().then((r) => r.map((s) => s.name)).catch(async () => (await import("@/lib/states-index")).ALL_STATES.map((s) => s.name));
      const queries = externalQueries(c, message, names);
      const topic = c.task === "TRAVEL" ? findMentionedStates(message, names.map((name) => ({ name }))).map((s) => s.name.toLowerCase()) : topicTokens(message);
      return queries.length ? searchExternal(queries, { travel: c.task === "TRAVEL", topic }) : [];
    })());
  }
  const settled = await Promise.allSettled(jobs);
  return settled.flatMap((s) => (s.status === "fulfilled" ? s.value : []));
}
