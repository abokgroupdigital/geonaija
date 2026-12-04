import BrandMark from "./BrandMark";
import { APP_VERSION } from "@/lib/version";
export default function Footer() {
  return (
    <footer className="bg-[#052E16] px-4 py-6 text-center sm:px-6 lg:px-8">
      <div className="inline-flex items-center gap-2 text-sm font-bold text-white">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white"><BrandMark size={26} /></span>
        Geo<span className="text-[#FACC15]">Naija</span>
      </div>
      <p className="mt-1 text-xs text-white/70">Explore. Discover. Know Nigeria.</p>
      <p className="mt-2 text-xs text-white/50">
        State boundaries: geoBoundaries.org (CC-BY 4.0) · Base map: © OpenStreetMap contributors
      </p>
      <p className="mt-1 text-xs text-white/40">GeoNaija version {APP_VERSION}</p>
    </footer>
  );
}