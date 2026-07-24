"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Compass, Sparkles, Bookmark, User, LucideIcon } from "lucide-react";

interface NavItem {
  Icon: LucideIcon;
  label: string;
  href?: string;
  comingSoon?: boolean;
}

const items: NavItem[] = [
  { Icon: Home, label: "Home", href: "/" },
  { Icon: Compass, label: "Explore", href: "/#explore" },
  { Icon: Sparkles, label: "AI Assistant", comingSoon: true },
  { Icon: Bookmark, label: "Bookmarks", comingSoon: true },
  { Icon: User, label: "Profile", comingSoon: true },
];

export default function MobileBottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    >
      <ul className="flex items-center justify-between px-2 py-2">
        {items.map(({ Icon, label, href, comingSoon }) => {
          if (comingSoon || !href) {
            return (
              <li key={label} className="flex-1">
                <div
                  aria-disabled="true"
                  title="Coming soon"
                  className="relative flex w-full cursor-not-allowed flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium text-slate-300"
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                  <span>{label}</span>
                  <span className="absolute -top-1 right-2 rounded-full bg-[#16A34A]/10 px-1 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-[#16A34A]">
                    Soon
                  </span>
                </div>
              </li>
            );
          }

          const isActive = href === pathname;

          return (
            <li key={label} className="flex-1">
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className="flex w-full flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A]"
              >
                <Icon
                  className={`h-5 w-5 ${isActive ? "text-[#16A34A]" : "text-slate-400"}`}
                  strokeWidth={isActive ? 2.25 : 1.75}
                />
                <span className={isActive ? "text-[#16A34A]" : "text-slate-400"}>
                  {label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}