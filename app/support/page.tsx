import Link from "next/link";

const faqs = [
  {
    q: "Why doesn't my state show any data yet?",
    a: "We're building GeoNaija's content zone by zone, verifying every fact before it goes live, rather than filling states with placeholder information. Check the States page for current progress — it updates as more states are completed.",
  },
  {
    q: "Where does the information come from?",
    a: "Every fact is individually researched and verified — governors, population figures, resources, and history. State boundaries come from geoBoundaries.org, and the base map from OpenStreetMap.",
  },
  {
    q: "How often is the information updated?",
    a: "We revisit and correct information as things change — for example, when a governor's status changes. If you spot something outdated, please let us know via Contact.",
  },
  {
    q: "Is this an official Nigerian government website?",
    a: "No — GeoNaija is an independent platform, not affiliated with the Nigerian government.",
  },
  {
    q: "I found an error — how do I report it?",
    a: "Please use the Contact page with details of what's incorrect and which state it concerns.",
  },
];

export default function SupportPage() {
  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Home</Link>
          <Link href="/support" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">Support</Link>
          <Link href="/contact" className="text-xs font-medium text-white/70 hover:text-white">Contact</Link>
        </div>
      </nav>

      <div className="mx-auto max-w-2xl p-5 sm:p-10">
        <h1 className="font-display text-2xl font-bold text-ink">Support &amp; FAQ</h1>
        <div className="mt-6 flex flex-col gap-5">
          {faqs.map((f) => (
            <div key={f.q} className="border-b border-border pb-4">
              <h2 className="text-sm font-semibold text-ink">{f.q}</h2>
              <p className="mt-1.5 text-sm text-body">{f.a}</p>
            </div>
          ))}
        </div>
        <p className="mt-6 text-sm text-muted">
          Still need help? <Link href="/contact" className="text-primary hover:underline">Contact us</Link>.
        </p>
      </div>
    </main>
  );
}