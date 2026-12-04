import prisma from "@/lib/prisma";
import { buildLifeScenarios } from "@/lib/games/life";
import { classifyDbError, type DbIssue } from "@/lib/db-health";
import LifeClient from "./LifeClient";

export const metadata = { title: "GeoNaija Life — Where would you build your life?", description: "A game about Nigeria's states: match farmers, entrepreneurs, geologists and travellers to the right state." };
export const dynamic = "force-dynamic";

export default async function LifePage() {
  let scenarios: ReturnType<typeof buildLifeScenarios> = [];
  let stateCount = 0;
  let dbIssue: DbIssue = "NONE";
  try {
    const states = await prisma.state.findMany({
      select: { name: true, capital: true, geopoliticalZone: true, mainCrops: true, keySectors: true, touristAttractions: true, resources: { select: { name: true } } },
    });
    stateCount = states.length;
    scenarios = buildLifeScenarios(states, 10);
  } catch (e) {
    // Never disguise a database problem as "not enough data".
    console.error("GeoNaija Life: could not load states:", e);
    dbIssue = classifyDbError(e);
  }
  return <LifeClient scenarios={scenarios} stateCount={stateCount} dbIssue={dbIssue} />;
}
