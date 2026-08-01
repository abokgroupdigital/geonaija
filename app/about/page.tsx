import Link from "next/link";

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-page">
      <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
        <Link href="/" className="font-display text-base font-bold text-white">
          Geo<span className="text-gold">Naija</span>
        </Link>
        <div className="hidden gap-4 sm:flex">
          <Link href="/" className="text-xs font-medium text-white/70 hover:text-white">Home</Link>
          <Link href="/states" className="text-xs font-medium text-white/70 hover:text-white">States</Link>
          <Link href="/quiz" className="text-xs font-medium text-white/70 hover:text-white">Quiz</Link>
          <Link href="/about" className="border-b-2 border-gold pb-0.5 text-xs font-medium text-white">About</Link>
        </div>
      </nav>

      <div className="mx-auto max-w-2xl p-5 sm:p-10">
        <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">About GeoNaija</h1>
        <p className="mt-4 text-sm leading-relaxed text-body">
          GeoNaija is an interactive platform for exploring Nigeria&apos;s 36 states and the FCT —
          governance, natural resources, tourism, agriculture, and investment data, built for
          investors, researchers, students, government agencies, and anyone curious about the country.
        </p>

        <h2 className="mt-6 text-xs font-semibold uppercase tracking-wide text-primary">Our approach to accuracy</h2>
        <p className="mt-2 text-sm leading-relaxed text-body">
          Every fact on this site — governors, population figures, resources, history — is individually
          researched and verified, not generated from assumption. Our state boundaries come from
          geoBoundaries.org, an open academic dataset, and our base map from OpenStreetMap.
        </p>

        <h2 className="mt-6 text-xs font-semibold uppercase tracking-wide text-primary">Where we are</h2>
        <p className="mt-2 text-sm leading-relaxed text-body">
          We&apos;re building this state by state, zone by zone, rather than rushing incomplete data live.
          Check the <Link href="/states" className="text-primary hover:underline">States page</Link> to
          see current progress — every state not yet profiled says so honestly, rather than showing
          placeholder or guessed information.
        </p>

        <h2 className="mt-6 text-xs font-semibold uppercase tracking-wide text-primary">Independence</h2>
        <p className="mt-2 text-sm leading-relaxed text-body">
          GeoNaija is an independent platform, not an official Nigerian government website.
        </p>
      </div>
    </main>
  );
}