import { getAllStatesLite, getStateBanners } from "../actions";
import StatesClient from "./StatesClient";
import DbNotice from "../components/DbNotice";
import { classifyDbError } from "@/lib/db-health";

// Cached for 5 minutes; admin saves refresh it immediately (lib/revalidate.ts).
export const revalidate = 300;

export default async function StatesPage() {
  let names: string[];
  let banners: Awaited<ReturnType<typeof getStateBanners>>;
  try {
    // banners never throw, so the two reads can safely run at the same time
    const [states, b] = await Promise.all([getAllStatesLite(), getStateBanners()]);
    names = states.map((s) => s.name);
    banners = b;
  } catch (e) {
    console.error("States list: database error:", e);
    return <DbNotice issue={classifyDbError(e) as "OTHER"} />;
  }
  return <StatesClient profiledNames={names} banners={banners} />;
}
