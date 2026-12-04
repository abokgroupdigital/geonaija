import SiteNav from "@/app/components/geonaija/SiteNav";
import SiteFooter from "@/app/components/geonaija/SiteFooter";
import { buildProfile, type StateRecord } from "@/lib/state-profile";
import Hero from "./Hero";
import QuickFacts from "./QuickFacts";
import Overview from "./Overview";
import DiscoverStrip from "./DiscoverStrip";
import Governance from "./Governance";
import ResourceCards from "./ResourceCards";
import TourismGallery from "./TourismGallery";
import Economy from "./Economy";
import Education from "./Education";
import GovernmentContact from "./GovernmentContact";
import ExploreMore from "./ExploreMore";
import { cardCls } from "./Section";

/** The single layout used by all 37 profiles. Everything state-specific arrives through `state`; nothing is hard-coded here. */
export default function StateProfile({ state }: { state: StateRecord }) {
  const p = buildProfile(state);
  const short = p.displayName;
  return (
    <main className="min-h-screen bg-page">
      <SiteNav active="/states" />
      <Hero p={p} />
      <div className="mx-auto max-w-6xl space-y-10 px-5 py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          {p.overview && (
            <section id="overview" aria-labelledby="overview-h" className={cardCls}>
              <h2 id="overview-h" className="mb-3 font-display text-base font-bold uppercase tracking-wide text-primary-dark">Overview</h2>
              <Overview text={p.overview} />
            </section>
          )}
          <QuickFacts facts={p.facts} />
        </div>
        <DiscoverStrip name={short} items={p.discover} />
        <Governance p={p} profileText={state.governorProfile} />
        <ResourceCards items={p.resources} />
        <TourismGallery intro={state.tourismOverview} items={[...p.attractions, ...p.festivals]} />
        <Economy agriculture={state.agricultureOverview} crops={state.mainCrops} minerals={p.resources} industries={p.industries} industryNames={state.industries ?? []}
          investment={state.investmentOverview} sectors={state.keySectors} infrastructureText={state.infrastructureOverview} infrastructure={p.infrastructure} />
        <Education items={p.universities} />
        <GovernmentContact c={p.contact} name={short} />
        <ExploreMore />
      </div>
      <SiteFooter />
    </main>
  );
}
