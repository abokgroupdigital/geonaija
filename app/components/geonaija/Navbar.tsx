"use client";

import BrandMark from "./BrandMark";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Search, Bell, Menu, X } from "lucide-react";
import { Show, UserButton } from "@clerk/nextjs";

const authOn = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

const navLinks: { label: string; href: string; comingSoon?: boolean }[] = [
  { label: "Home", href: "/" },
  { label: "States", href: "/states" },
  { label: "Natural Resources", href: "/resources" },
  { label: "Compare", href: "/compare" },
  { label: "Games", href: "/games" },
  { label: "GeoNaija SI", href: "/si" },
];

/** Small pill used to flag features that aren't live yet. */
function ComingSoonBadge() {
  return (
    <span className="rounded-full bg-[#FACC15]/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#FACC15]">
      Soon
    </span>
  );
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "bg-[#052E16]/70 backdrop-blur-xl border-b border-white/10 shadow-lg shadow-black/10"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-md">
            <BrandMark size={34} />
          </span>
          <span className="text-lg font-bold text-white tracking-tight">
            Geo<span className="text-[#FACC15]">Naija</span>
          </span>
        </Link>

        {/* Desktop links */}
        <ul className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) =>
            link.comingSoon ? (
              <li key={link.label}>
                <span
                  aria-disabled="true"
                  title="Coming soon"
                  className="flex cursor-not-allowed items-center gap-1.5 text-sm font-medium text-white/40"
                >
                  {link.label}
                  <ComingSoonBadge />
                </span>
              </li>
            ) : (
              <li key={link.label}>
                <Link
                  href={link.href}
                  className="text-sm font-medium text-white/80 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15] rounded-sm"
                >
                  {link.label}
                </Link>
              </li>
            )
          )}
        </ul>

        {/* Right side (desktop) */}
        <div className="hidden items-center gap-4 md:flex">
          <button
            aria-label="Search"
            className="rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <Search className="h-5 w-5" />
          </button>
          <button
            aria-label="Notifications"
            className="rounded-full p-2 text-white/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <Bell className="h-5 w-5" />
          </button>
          {authOn ? (
            <>
              <Show when="signed-out">
                <Link href="/sign-in" className="text-sm font-semibold text-white/90 hover:text-white">Sign in</Link>
                <Link href="/sign-up" className="rounded-full bg-[#16A34A] px-5 py-2 text-sm font-semibold text-white shadow-md hover:bg-[#15803D]">Sign up</Link>
              </Show>
              <Show when="signed-in">
                <Link href="/bookmarks" className="text-sm font-semibold text-white/90 hover:text-white">Bookmarks</Link>
                <Link href="/profile" className="text-sm font-semibold text-white/90 hover:text-white">Profile</Link>
                <UserButton />
              </Show>
            </>
          ) : (
            <span title="Accounts are not enabled yet" className="flex cursor-not-allowed items-center gap-1.5 rounded-full bg-white/10 px-5 py-2 text-sm font-semibold text-white/50">
              Sign In <ComingSoonBadge />
            </span>
          )}
        </div>

        {/* Mobile top app bar controls */}
        <div className="flex items-center gap-2 md:hidden">
          <button
            aria-label="Notifications"
            className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            <Bell className="h-5 w-5" />
          </button>
          <button
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-full p-2 text-white/80 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FACC15]"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {/* Mobile dropdown menu */}
      {mobileOpen && (
          <div
            className="gn-rise border-t border-white/10 bg-[#052E16]/95 backdrop-blur-xl md:hidden"
          >
            <ul className="flex flex-col gap-1 px-4 py-3">
              {navLinks.map((link) =>
                link.comingSoon ? (
                  <li key={link.label}>
                    <span
                      aria-disabled="true"
                      title="Coming soon"
                      className="flex cursor-not-allowed items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-white/40"
                    >
                      {link.label}
                      <ComingSoonBadge />
                    </span>
                  </li>
                ) : (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      onClick={() => setMobileOpen(false)}
                      className="block rounded-lg px-3 py-2 text-sm font-medium text-white/85 hover:bg-white/10"
                    >
                      {link.label}
                    </Link>
                  </li>
                )
              )}
              <li className="mt-2">
                {authOn ? (
                  <>
                    <Show when="signed-out">
                      <div className="flex gap-2">
                        <Link href="/sign-in" onClick={() => setMobileOpen(false)} className="flex-1 rounded-full bg-white/10 px-5 py-2 text-center text-sm font-semibold text-white">Sign in</Link>
                        <Link href="/sign-up" onClick={() => setMobileOpen(false)} className="flex-1 rounded-full bg-[#16A34A] px-5 py-2 text-center text-sm font-semibold text-white">Sign up</Link>
                      </div>
                    </Show>
                    <Show when="signed-in">
                      <div className="flex items-center justify-center gap-4 py-1">
                        <Link href="/bookmarks" onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-white/90">Bookmarks</Link>
                        <Link href="/profile" onClick={() => setMobileOpen(false)} className="text-sm font-semibold text-white/90">Profile</Link>
                        <UserButton />
                      </div>
                    </Show>
                  </>
                ) : (
                  <span title="Accounts are not enabled yet" className="flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-full bg-white/10 px-5 py-2 text-sm font-semibold text-white/50">
                    Sign In <ComingSoonBadge />
                  </span>
                )}
              </li>
            </ul>
          </div>
        )}
    </header>
  );
}