export default function Footer() {
  return (
    <footer className="bg-[#052E16] px-4 py-6 text-center sm:px-6 lg:px-8">
      <div className="text-sm font-bold text-white">
        Geo<span className="text-[#FACC15]">Naija</span>
      </div>
      <p className="mt-2 text-xs text-white/50">
        State boundaries: geoBoundaries.org (CC-BY 4.0) · Base map: © OpenStreetMap contributors
      </p>
    </footer>
  );
}