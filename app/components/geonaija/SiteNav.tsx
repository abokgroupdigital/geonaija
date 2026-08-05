import Link from "next/link";

const NAV_LINKS = [
  { label: "Map", href: "/" },
  { label: "States", href: "/states" },
  { label: "Natural Resources", href: "/resources" },
  { label: "Compare", href: "/compare" },
  { label: "Games", href: "/games" },
];

export default function SiteNav({ active }: { active?: string }) {
  return (
    <nav className="flex h-11 items-center justify-between bg-primary px-5 sm:px-8">
      <Link href="/" className="font-display text-base font-bold text-white">
        Geo<span className="text-gold">Naija</span>
      </Link>
      <div className="hidden gap-4 sm:flex">
        {NAV_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={
              active === link.href
                ? "border-b-2 border-gold pb-0.5 text-xs font-medium text-white"
                : "text-xs font-medium text-white/70 hover:text-white"
            }
          >
            {link.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}