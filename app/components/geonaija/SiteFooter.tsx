import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="border-t border-border bg-white px-5 py-4 text-center sm:px-8">
      <div className="flex justify-center gap-4 text-xs text-muted">
        <Link href="/about" className="hover:text-primary">About</Link>
        <Link href="/support" className="hover:text-primary">Support</Link>
        <Link href="/contact" className="hover:text-primary">Contact</Link>
      </div>
      <p className="mt-2 text-[10px] text-faint">
        State boundaries: geoBoundaries.org (CC-BY 4.0) · Base map: © OpenStreetMap contributors
      </p>
    </footer>
  );
}