"use client";

import { motion } from "framer-motion";
import { Flame, Gem, Mountain, Fuel, Layers, Pickaxe, LucideIcon } from "lucide-react";

interface Resource {
  Icon: LucideIcon;
  name: string;
  states: string;
}

const resources: Resource[] = [
  { Icon: Fuel, name: "Crude Oil", states: "Rivers, Delta, Bayelsa, Akwa Ibom" },
  { Icon: Flame, name: "Natural Gas", states: "Rivers, Delta, Bayelsa" },
  { Icon: Layers, name: "Limestone", states: "Cross River, Sokoto, Benue" },
  { Icon: Gem, name: "Gold", states: "Zamfara, Osun, Niger" },
  { Icon: Mountain, name: "Coal", states: "Enugu, Kogi, Benue" },
  { Icon: Pickaxe, name: "Iron Ore", states: "Kogi, Enugu, Niger" },
];

export default function PopularResources() {
  return (
    <section id="resources" className="bg-[#052E16] py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Popular Resources
            </h2>
            <p className="mt-2 text-base text-white/60">
              Nigeria&rsquo;s natural wealth, state by state.
            </p>
          </div>
        </div>

        <div
          className="mt-8 flex gap-5 overflow-x-auto pb-4 [-ms-overflow-style:none] scrollbar-none [&::-webkit-scrollbar]:hidden"
          role="region"
          aria-label="Scrollable list of popular natural resources"
        >
          {resources.map(({ Icon, name, states }, i) => (
            <motion.div
              key={name}
              initial={{ opacity: 0, x: 24 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-10% 0px" }}
              transition={{ duration: 0.45, delay: i * 0.06, ease: "easeOut" }}
              whileHover={{
                y: -4,
                boxShadow: "0 0 32px rgba(250,204,21,0.25)",
              }}
              className="w-64 shrink-0 rounded-2xl border border-white/10 bg-white/5 p-6 backdrop-blur-md transition-colors duration-300 hover:border-[#FACC15]/40 hover:bg-white/10"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#FACC15]/15">
                <Icon className="h-6 w-6 text-[#FACC15]" strokeWidth={1.75} />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-white">{name}</h3>
              <p className="mt-1.5 text-sm text-white/50">Found in: {states}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}