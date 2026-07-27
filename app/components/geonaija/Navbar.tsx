"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Bell, Menu, X } from "lucide-react";

const navLinks = [
  { label: "Home", href: "/" },
  { label: "States", href: "/states" },
  { label: "Natural Resources", href: "/resources" },
  { label: "Compare", href: "/compare" },
  { label: "AI Assistant", href: "/#ai-assistant", comingSoon: true },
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
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#16A34A] text-white font-bold shadow-md">
            G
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
          <motion.button
            type="button"
            disabled
            title="Sign in is coming soon — the map and all data are free to explore without an account."
            whileHover={{ scale: 1.02 }}
            className="flex cursor-not-allowed items-center gap-1.5 rounded-full bg-white/10 px-5 py-2 text-sm font-semibold text-white/50 shadow-inner"
          >
            Sign In
            <ComingSoonBadge />
          </motion.button>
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
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="border-t border-white/10 bg-[#052E16]/95 backdrop-blur-xl md:hidden"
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
              <li>
                <button
                  type="button"
                  disabled
                  title="Sign in is coming soon — the map and all data are free to explore without an account."
                  className="mt-2 flex w-full cursor-not-allowed items-center justify-center gap-1.5 rounded-full bg-white/10 px-5 py-2 text-sm font-semibold text-white/50 shadow-inner"
                >
                  Sign In
                  <ComingSoonBadge />
                </button>
              </li>
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}