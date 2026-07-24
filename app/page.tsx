import Navbar from "./components/geonaija/Navbar";
import HeroSection from "./components/geonaija/HeroSection";
import ExploreSection from "./components/geonaija/ExploreSection";
import PopularResources from "./components/geonaija/PopularResources";
import Footer from "./components/geonaija/Footer";
import MobileBottomNav from "./components/geonaija/MobileBottomNav";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] pb-16 md:pb-0">
      <Navbar />
      <HeroSection />
      <ExploreSection />
      <PopularResources />
      <Footer />
      <MobileBottomNav />
    </main>
  );
}