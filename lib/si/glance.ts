import prisma from "@/lib/prisma";
import { loadHomeCards } from "@/lib/si/homepage-db";
import type { HomeCard } from "@/lib/si/homepage-assets";
import type { ActivityId } from "@/lib/si/activities";
import { ALL_STATES } from "@/lib/states-index";
import { NIGERIA_POPULATION } from "@/lib/state-facts";

/** Server-side data for the SI side panel and discovery cards. Everything comes from the database; failures degrade to empty values. */
export interface SiPageData {
  states: string[];
  glance: { states: number; population: number | null; landAreaKm2: number | null };
  cards: HomeCard[];
  popular: PopularItem[];
}

export interface PopularItem { label: string; prompt: string; activity: ActivityId; icon: "mineral" | "tourism" | "university" | "agriculture" }

/** The 36 states + FCT, alphabetical. Used only when the database cannot supply the list, so the pickers are never empty. */
const FALLBACK_STATE_NAMES = ALL_STATES.map((s) => s.name).sort((a, b) => a.localeCompare(b));

export async function loadSiPageData(): Promise<SiPageData> {
  // Each query is independent: before, one failing query (for example the photo columns on a database that has not
  // been migrated yet) emptied the whole result, and the state pickers in Plan a trip / Explore came up blank.
  let rows: { name: string; population: number; landAreaKm2: number }[] = [];
  try {
    rows = await prisma.state.findMany({ select: { name: true, population: true, landAreaKm2: true }, orderBy: { name: "asc" } });
  } catch (e) {
    console.warn("[GeoNaija SI] states unavailable, using the built-in list:", e instanceof Error ? e.message : e);
  }

  // "Popular This Week": built from GeoNaija's own content. There is no page-view tracking, so nothing here claims a count.
  const popular: PopularItem[] = [];
  try {
    const tinWhere = { type: "MINERAL" as const, name: { contains: "tin", mode: "insensitive" as const } };
    const tin = (await prisma.resource.findFirst({ where: { ...tinWhere, state: { name: "Plateau" } }, select: { name: true, state: { select: { name: true } } } })) ?? await prisma.resource.findFirst({ where: tinWhere, select: { name: true, state: { select: { name: true } } } });
    const any = tin ?? (await prisma.resource.findFirst({ where: { type: "MINERAL" }, select: { name: true, state: { select: { name: true } } }, orderBy: { name: "asc" } }));
    if (any) popular.push({ label: `${any.name} mining in ${any.state.name} State`, prompt: `Tell me about ${any.name.toLowerCase()} in ${any.state.name} State: where it is found, how it is mined and why it matters.`, activity: "explore", icon: "mineral" });
  } catch (e) { console.warn("[GeoNaija SI] popular resource unavailable:", e instanceof Error ? e.message : e); }
  popular.push(
    { label: "Top tourist sites in Nigeria", prompt: "What are the top tourist sites in Nigeria? Group them by region and say what makes each worth visiting.", activity: "explore", icon: "tourism" },
    { label: "Federal universities in Nigeria", prompt: "List the federal universities in Nigeria by state.", activity: "explore", icon: "university" },
    { label: "Agriculture in Nigeria", prompt: "Explain agriculture in Nigeria: the main crops, where they are grown and why farming matters to the economy.", activity: "research", icon: "agriculture" },
  );

  const cards = await loadHomeCards().catch(() => [] as HomeCard[]);

  const land = rows.filter((r) => r.landAreaKm2 > 0);
  return {
    states: rows.length > 0 ? rows.map((r) => r.name) : FALLBACK_STATE_NAMES,
    // The national population is an estimate (lib/state-facts.ts). It is not the sum of the state records, which hold the 2006 census counts.
    glance: rows.length > 0
      ? { states: rows.length, population: NIGERIA_POPULATION.value, landAreaKm2: land.length === rows.length ? land.reduce((a, r) => a + r.landAreaKm2, 0) : null }
      : { states: FALLBACK_STATE_NAMES.length, population: NIGERIA_POPULATION.value, landAreaKm2: null },
    cards, popular,
  };
}
