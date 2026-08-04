"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Map,
  Landmark,
  Mountain,
  Users,
  Building2,
  Compass,
  Gamepad2,
  Puzzle,
  LucideIcon,
} from "lucide-react";

interface Feature {
  Icon: LucideIcon;
  title: string;
  description: string;
  href?: string;
}

const features: Feature[] = [
  {
    Icon: Map,
    title: "Interactive Map",
    description: "Tap into any state and see its borders, terrain, and neighbors come alive.",
    href: "/",
  },
  {
    Icon: Puzzle,
    title: "Map Puzzle",
    description: "Piece together the map of Nigeria, state by state — no timer, just get all 37 right.",
    href: "/puzzle",
  },
  {
    Icon: Landmark,
    title: "State Capitals",
    description: "Every capital city, from Abeokuta to Yenagoa, with the facts that matter.",
    href: "/states",
  },
  {
    Icon: Mountain,
    title: "Natural Resources",
    description: "Crude oil, limestone, gold, and more — mapped to the states that hold them.",
    href: "/resources",
  },
  {
    Icon: Users,
    title: "Population & Regions",
    description: "Demographics and regional breakdowns across all 36 states and the FCT.",
    href: "/states",
  },
  {
    Icon: Building2,
    title: "Government",
    description: "Governors, local government structures, and how each state is run.",
    href: "/",
  },
  {
    Icon: Compass,
    title: "Quiz",
    description: "Test your knowledge of Nigeria's states, governors, and resources — built from real, verified data.",
    href: "/quiz",
  },
  {
    Icon: Gamepad2,
    title: "Find the State",
    description: "Race the clock to click the right state on the map — all 37, no login needed.",
    href: "/game",
  },
];

export default function ExploreSection() {
  return (
    <section id="explore" className="bg-[#F8FAFC] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="rounded-3xl bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-10 lg:p-14">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Explore Nigeria
            </h2>
            <p className="mt-3 text-base text-slate-500 sm:text-lg">
              Everything about Nigeria at your fingertips.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
            {features.map(({ Icon, title, description, href }, i) => {
              const card = (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-10% 0px" }}
                  transition={{ duration: 0.5, delay: i * 0.06, ease: "easeOut" }}
                  whileHover={{ scale: 1.03, y: -4 }}
                  className="group cursor-pointer rounded-2xl border border-slate-100 bg-white p-6 shadow-sm transition-shadow duration-300 hover:shadow-2xl hover:shadow-[#16A34A]/10 focus-within:ring-2 focus-within:ring-[#16A34A]"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#16A34A]/10 transition-colors duration-300 group-hover:bg-[#16A34A]">
                    <Icon
                      className="h-6 w-6 text-[#16A34A] transition-colors duration-300 group-hover:text-white"
                      strokeWidth={1.75}
                    />
                  </div>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-500">
                    {description}
                  </p>
                </motion.div>
              );

              // Every card here now has a real destination, so every card
              // renders as an actual link.
              return href ? (
                <Link
                  key={title}
                  href={href}
                  aria-label={`Explore ${title}`}
                  className="block rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#16A34A] focus-visible:ring-offset-2"
                >
                  {card}
                </Link>
              ) : (
                <div key={title}>{card}</div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}