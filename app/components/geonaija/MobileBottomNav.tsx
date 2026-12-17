"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Home, Compass, Sparkles, Bookmark, User, LucideIcon } from "lucide-react";

interface NavItem {
  Icon: LucideIcon;
  label: string;
  href: string;
}

const items: NavItem[] = [
  { Icon: Home, label: "Home", href: "/" },
  { Icon: Compass, label: "Explore", href: "/#explore" },
  { Icon: Sparkles, label: "SI", href: "/si" },
  { Icon: Bookmark, label: "Bookmarks", href: "/bookmarks" },
  { Icon: User, label: "Profile", href: "/profile" },
];

export default function MobileBottomNav() {
  const pathname = usePathname();
  const [tapped, setTapped] = useState<string | null>(null);
  const [exploreInView, setExploreInView] = useState(false);

  useEffect(() => {
    if (pathname !== "/") return;
    const el = document.getElementById("explore");
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setExploreInView(entry.isIntersecting),
      { rootMargin: "-40% 0px -40% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pathname]);

  const activeLabel =
    tapped ??
    (pathname.startsWith("/si")
      ? "SI"
      : pathname.startsWith("/bookmarks")
        ? "Bookmarks"
        : pathname.startsWith("/profile")
          ? "Profile"
          : pathname === "/"
            ? exploreInView
              ? "Explore"
              : "Home"
            : null);

  function handleTap(label: string) {
    if (label === "Explore") setExploreInView(true);
    else if (label === "Home") setExploreInView(false);
    else setTapped(label);
  }

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200 bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    >
      <ul className="flex items-center justify-between px-2 py-2">
        {items.map(({ Icon, label, href }) => {
          const isActive = activeLabel === label;
          return (
            <li key={label} className="flex-1">
              <Link
                href={href}
                onClick={() => handleTap(label)}
                aria-current={isActive ? "page" : undefined}
                className={`flex w-full flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-medium transition-colors active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] ${isActive ? "bg-[#16A34A]/10" : ""}`}
              >
                <Icon
                  className={`h-5 w-5 ${isActive ? "text-[#16A34A]" : "text-slate-400"}`}
                  strokeWidth={isActive ? 2.25 : 1.75}
                />
                <span className={isActive ? "text-[#16A34A]" : "text-slate-400"}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
