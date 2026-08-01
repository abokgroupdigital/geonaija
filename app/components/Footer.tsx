import Link from "next/link";

export default function Footer() {
  return (
    <footer className="bg-[#052E16] px-4 py-6 text-center sm:px-6 lg:px-8">
      <div className="text-sm font-bold text-white">
        Geo<span className="text-[#FACC15]">Naija</span>
      </div>
      <div className="mt-3 flex justify-center gap-4 text-xs text-white/70">
        <Link href="/about" className="hover:text-white">About</Link>
        <Link href="/support" className="hover:text-white">Support</Link>
        <Link href="/contact" className="hover:text-white">Contact</Link>
      </div>
      <p className="mt-3 text-xs text-white/50">
        State boundaries: geoBoundaries.org (CC-BY 4.0) · Base map: © OpenStreetMap contributors
      </p>
    </footer>
  );
}