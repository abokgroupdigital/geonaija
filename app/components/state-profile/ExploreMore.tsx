import Link from "next/link";

const LINKS = [
  { href: "/resources", label: "Natural resources" },
  { href: "/compare", label: "Compare states" },
  { href: "/games/quiz", label: "Take the quiz" },
  { href: "/news", label: "Latest news" },
  { href: "/states", label: "All states" },
];

export default function ExploreMore() {
  return (
    <nav aria-label="Explore more" className="rounded-2xl bg-mint p-4">
      <p className="font-display text-sm font-bold uppercase tracking-wide text-primary-dark">Explore more</p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {LINKS.map((l) => <li key={l.href}><Link href={l.href} className="inline-block rounded-lg bg-white px-3 py-2 text-sm font-medium text-ink shadow-sm hover:text-primary">{l.label}</Link></li>)}
      </ul>
    </nav>
  );
}
