"use client";

import { useEffect, useRef } from "react";
import {
  motion,
  useInView,
  useMotionValue,
  useSpring,
  useReducedMotion,
} from "framer-motion";

interface StatCardProps {
  /** Numeric value to count up to. Ignored (rendered as-is) when `value` is not numeric, e.g. "∞". */
  value: number | string;
  label: string;
  suffix?: string;
  delay?: number;
}

function AnimatedNumber({ value, suffix }: { value: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-10% 0px" });
  const prefersReducedMotion = useReducedMotion();
  const motionValue = useMotionValue(0);
  const spring = useSpring(motionValue, { damping: 30, stiffness: 90 });

  useEffect(() => {
    if (!inView) return;
    if (prefersReducedMotion) {
      motionValue.set(value);
      return;
    }
    motionValue.set(value);
  }, [inView, value, prefersReducedMotion, motionValue]);

  useEffect(() => {
    const unsubscribe = spring.on("change", (latest) => {
      if (ref.current) {
        ref.current.textContent = `${Math.round(latest).toLocaleString()}${
          suffix ?? ""
        }`;
      }
    });
    return unsubscribe;
  }, [spring, suffix]);

  return <span ref={ref}>0{suffix}</span>;
}

export default function StatCard({ value, label, suffix, delay = 0 }: StatCardProps) {
  const isNumeric = typeof value === "number";

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-10% 0px" }}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
      whileHover={{ y: -4, boxShadow: "0 12px 32px -8px rgba(5, 46, 22, 0.35)" }}
      className="rounded-2xl border border-white/10 bg-white/5 backdrop-blur-md px-5 py-4 text-center transition-colors hover:bg-white/10 focus-within:ring-2 focus-within:ring-[#FACC15]"
    >
      <div className="text-2xl sm:text-3xl font-bold text-white tabular-nums">
        {isNumeric ? (
          <AnimatedNumber value={value as number} suffix={suffix} />
        ) : (
          <span>{value}</span>
        )}
      </div>
      <div className="mt-1 text-xs sm:text-sm text-white/70">{label}</div>
    </motion.div>
  );
}