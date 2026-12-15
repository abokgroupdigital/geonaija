import SiteNav from "@/app/components/geonaija/SiteNav";
import SiteFooter from "@/app/components/geonaija/SiteFooter";
import { buildProfile } from "@/lib/state-profile";
import { allReferences, areaTerms, buildFaqs, buildJsonLd, landAreaNote, lgaTotal, populationNote, publishedLgas, type GeoRecord } from "@/lib/state-geography";
import { jsonLdString } from "@/lib/seo";
import { publicSiteUrl } from "@/lib/admin-host";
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
import Breadcrumbs from "./Breadcrumbs";
import PageNav from "./PageNav";
import LocalGovernments from "./LocalGovernments";
import { MajorTowns, Neighbours } from "./Towns";
import Faq from "./Faq";
import References from "./References";

/** The single layout used by all 37 profiles. Everything state-specific arrives through `state`; nothing is hard-coded here. */
export default function StateProfile({ state }: { state: GeoRecord }) {
  const p = buildProfile(state);
  const short = p.displayName;
  const lgas = publishedLgas(state);
  const towns = state.majorTowns ?? [];
  const neighbours = state.neighbouringStates ?? [];
  const faqs = buildFaqs(state);
  const refs = allReferences(state);
  // Population and land area say what they are (count / projection / estimate, which year, whose figure) instead of passing as "current".
  const facts = p.facts.map((f) => (f.label === "Population" ? { ...f, note: populationNote(state) } : f.label === "Land area" ? { ...f, note: landAreaNote(state) } : f));
  const nav = [
    p.overview && { id: "overview", label: "Overview" }, state.governorName && { id: "governance", label: p.isFct ? "Administration" : "Governor" },
    lgas.length > 0 && { id: "lgas", label: areaTerms(state.name).short }, towns.length > 0 && { id: "towns", label: "Major towns" }, neighbours.length > 0 && { id: "neighbours", label: "Neighbours" },
    p.resources.length > 0 && { id: "resources", label: "Resources" }, (p.attractions.length > 0 || state.tourismOverview) && { id: "tourism", label: "Tourism" },
    (state.agricultureOverview || state.investmentOverview) && { id: "economy", label: "Economy" }, p.universities.length > 0 && { id: "education", label: "Education" },
    faqs.length > 0 && { id: "faq", label: "FAQ" }, { id: "sources", label: "Sources" },
  ].filter((x): x is { id: string; label: string } => !!x);
  const jsonLd = buildJsonLd(state, publicSiteUrl(), faqs);
  return (
    <main className="min-h-screen bg-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(jsonLd) }} />
      <SiteNav active="/states" />
      <Breadcrumbs name={short} />
      <Hero p={p} />
      <div className="mx-auto max-w-6xl space-y-10 px-5 py-8 sm:py-10">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          {p.overview && (
            <section id="overview" aria-labelledby="overview-h" className={cardCls}>
              <h2 id="overview-h" className="mb-3 font-display text-base font-bold uppercase tracking-wide text-primary-dark">Overview</h2>
              <Overview text={p.overview} />
            </section>
          )}
          <QuickFacts facts={facts} />
        </div>
        <DiscoverStrip name={short} items={p.discover} />
        <PageNav name={short} items={nav} />
        <Governance p={p} profileText={state.governorProfile} />
        <LocalGovernments stateName={state.name} displayName={short} rows={lgas} total={lgaTotal(state)} />
        <div className="grid gap-6 md:grid-cols-2">
          <MajorTowns displayName={short} towns={towns} />
          <Neighbours displayName={short} names={neighbours} />
        </div>
        <ResourceCards items={p.resources} />
        <TourismGallery intro={state.tourismOverview} items={[...p.attractions, ...p.festivals]} />
        <Economy agriculture={state.agricultureOverview} crops={state.mainCrops} minerals={p.resources} industries={p.industries} industryNames={state.industries ?? []}
          investment={state.investmentOverview} sectors={state.keySectors} infrastructureText={state.infrastructureOverview} infrastructure={p.infrastructure} />
        <Education items={p.universities} />
        <GovernmentContact c={p.contact} name={short} />
        <Faq displayName={short} items={faqs} />
        <References items={refs} />
        <ExploreMore />
      </div>
      <SiteFooter />
    </main>
  );
}
