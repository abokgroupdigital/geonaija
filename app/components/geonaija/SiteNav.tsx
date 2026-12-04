import BrandMark from "./BrandMark";
import Link from "next/link";

export const NAV_LINKS = [
  { label: "Map", href: "/" },
  { label: "States", href: "/states" },
  { label: "Natural Resources", href: "/resources" },
  { label: "Compare", href: "/compare" },
  { label: "Games", href: "/games" },
  { label: "News", href: "/news" },
  { label: "SI", href: "/si" },
];

/** Shared secondary-page navigation. `active` is the href of the current section. */
export default function SiteNav({ active }: { active?: string }) {
  return (
    <nav aria-label="Site navigation" className="border-b border-border bg-white">
      <div className="mx-auto flex max-w-5xl items-center gap-4 px-5 py-3 text-sm font-medium">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-display font-bold text-primary">
          <BrandMark size={28} />
          GeoNaija
        </Link>
        <ul className="flex min-w-0 flex-1 items-center gap-4 overflow-x-auto whitespace-nowrap">
          {NAV_LINKS.filter((l) => l.href !== "/").map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                aria-current={active === l.href ? "page" : undefined}
                className={`inline-block border-b-2 py-1 ${active === l.href ? "border-primary font-semibold text-primary" : "border-transparent text-muted hover:text-ink"}`}
              >
                {l.label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </nav>
  );
}
