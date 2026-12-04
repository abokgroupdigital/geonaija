import Navbar from "./components/geonaija/Navbar";
import HeroSection from "./components/geonaija/HeroSection";
import ExploreSection from "./components/geonaija/ExploreSection";
import PopularResources from "./components/geonaija/PopularResources";
import Footer from "./components/geonaija/Footer";
import MobileBottomNav from "./components/geonaija/MobileBottomNav";
import { getStatsCached } from "@/lib/public-data";
import { jsonLdString, websiteJsonLd } from "@/lib/seo";

// Static page, refreshed hourly (and after admin edits) so the headline count is rendered on the server.
export const revalidate = 3600;

async function resourceCount() {
  try { return (await getStatsCached()).totalResources; } catch { return null; } // a DB hiccup must never crash the home page
}

export default async function HomePage() {
  const resources = await resourceCount();
  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-16 md:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(websiteJsonLd()) }} />
      <Navbar />
      <HeroSection resourceCount={resources} />
      <ExploreSection />
      <PopularResources />
      <Footer />
      <MobileBottomNav />
    </main>
  );
}