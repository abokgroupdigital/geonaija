"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  GraduationCap,
  Landmark,
  Sparkles,
  Compass,
  BookOpen,
  Navigation,
} from "lucide-react";

const orbitIcons = [
  { Icon: GraduationCap, label: "Education", angle: 0 },
  { Icon: Landmark, label: "Government", angle: 60 },
  { Icon: Sparkles, label: "AI", angle: 120 },
  { Icon: Compass, label: "Compass", angle: 180 },
  { Icon: BookOpen, label: "Books", angle: 240 },
  { Icon: Navigation, label: "Navigation", angle: 300 },
];

// Approximate pixel positions within the 400x460 viewBox below, computed by
// projecting each city's real latitude/longitude (Mercator, fitted to the
// map's extent) — not hand-placed.
const pins = [
  { x: 163.7, y: 231.6, label: "Abuja (FCT)" },
  { x: 53.3, y: 284.5, label: "Ibadan" },
  { x: 206.4, y: 205.1, label: "Jos" },
  { x: 35.6, y: 311.3, label: "Lagos" },
  { x: 148.9, y: 364.9, label: "Port Harcourt" },
];

// Real Nigeria national boundary, sourced from Natural Earth (public domain,
// 1:50m cultural vectors, via the `world-atlas` dataset), simplified with
// Douglas-Peucker and Mercator-projected to fit this 400x460 viewBox. This is
// an accurate outline, not a hand-drawn shape.
const NIGERIA_PATH =
  "M354.457,83.737L368.713,103.824L372.867,126.021L382.969,128.736L386,133.444L386,138.703L384.204,146.889L384.653,153.133L382.183,155.895L373.091,161.527L366.132,163.348L363.325,165.61L357.376,174.102L352.212,182.587L348.508,196.345L344.018,200.633L341.773,215.575L333.354,219.91L331.67,223.806L329.538,236.962L327.18,241.454L322.578,245.287L316.966,246.163L311.69,256.013L309.22,266.729L305.179,273.505L304.842,277.819L297.097,287.809L300.016,292.719L291.26,299.864L290.362,305.86L285.76,311.037L280.596,313.652L276.555,313.379L273.412,304.552L264.993,296.755L260.952,294.41L259.381,295.228L257.024,299.809L254.891,300.245L248.38,299.809L246.472,296.483L235.135,303.898L231.43,311.091L222.45,317.737L212.684,327.482L208.756,334.611L204.602,352.882L196.969,366.738L195.734,367.715L193.153,367.009L191.918,364.891L190.346,364.565L187.54,361.468L186.979,361.957L189.897,369.834L188.775,372.929L168.57,373.961L166.1,372.82L164.978,369.888L162.845,372.983L157.345,373.255L150.834,367.987L153.64,371.137L153.304,374.286L148.926,377.924L146.119,378.141L144.323,376.567L142.976,370.214L141.18,367.715L141.966,375.698L144.099,378.684L137.027,379.716L135.343,375.481L134.558,379.716L125.465,380.693L125.69,376.838L124.006,378.304L123.669,381.235L122.659,381.67L116.373,379.77L104.474,370.105L98.076,355.056L100.995,354.296L98.188,353.643L97.515,350.98L97.627,348.534L101.78,347.229L103.24,344.238L98.188,346.522L93.361,343.966L92.351,342.389L92.8,341.193L98.413,341.084L100.321,339.942L97.066,339.561L96.28,336.95L94.709,339.017L91.453,340.214L89.657,339.017L88.984,335.046L81.8,326.938L68.33,316.811L58.9,314.85L37.797,314.36L47.226,309.457L46.104,309.021L37.124,311.309L34.205,315.34L14.561,316.157L16.694,305.424L15.01,296.974L16.133,294.247L16.021,283.989L17.031,281.368L15.01,277L14,268.915L14.449,253.223L16.694,231.866L25.113,230.769L27.246,227.48L28.368,223.257L28.031,219.142L33.981,212.336L33.868,208.821L41.165,204.7L42.512,201.623L43.859,196.73L41.726,193.265L42.624,190.679L44.981,188.257L47.451,188.698L48.237,187.982L49.808,182.532L47.339,177.409L46.104,167.541L38.92,157.497L39.032,154.183L42.287,147.939L44.42,145.838L42.849,141.856L43.747,139.201L43.859,121.365L53.288,113.487L56.094,108.435L57.666,104.546L59.574,91.644L68.105,85.575L80.565,81.954L93.698,82.065L97.403,79.501L101.444,78.33L122.996,85.074L126.588,85.185L135.68,93.202L142.415,102.879L146.456,106.046L150.273,106.324L153.865,103.546L159.59,102.879L174.407,95.428L182.601,96.985L203.031,109.268L217.062,112.044L230.083,112.377L239.849,101.99L243.441,99.71L247.819,97.653L256.799,95.762L271.953,94.427L285.984,94.983L294.852,96.763L304.057,100.155L308.098,103.435L318.762,103.324L320.333,100.1L324.823,95.873L331.558,91.922L341.549,87.97L345.702,84.795Z";

export default function NigeriaMapVisual() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative mx-auto aspect-square w-full max-w-md sm:max-w-lg">
      {/* Ambient glow */}
      <div
        aria-hidden
        className="absolute inset-0 rounded-full bg-[#16A34A]/30 blur-3xl"
      />

      {/* Orbiting icons */}
      <div className="absolute inset-0" aria-hidden>
        {orbitIcons.map(({ Icon, label, angle }, i) => (
          <motion.div
            key={label}
            className="absolute left-1/2 top-1/2 h-10 w-10 sm:h-12 sm:w-12"
            style={{ marginLeft: -20, marginTop: -20 }}
            animate={
              prefersReducedMotion
                ? undefined
                : { rotate: 360 }
            }
            transition={{
              duration: 40,
              repeat: Infinity,
              ease: "linear",
              delay: i * -6,
            }}
            initial={{ rotate: angle }}
          >
            <div
              className="flex h-10 w-10 -translate-y-37.5 items-center justify-center rounded-xl border border-white/20 bg-white/10 shadow-lg backdrop-blur-md sm:h-12 sm:w-12 sm:-translate-y-47.5"
              style={{ transform: `rotate(${-angle}deg) translateY(-150px)` }}
            >
              <Icon className="h-5 w-5 text-[#FACC15] sm:h-6 sm:w-6" strokeWidth={1.75} />
            </div>
          </motion.div>
        ))}
      </div>

      {/* Floating map card */}
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : { y: [0, -14, 0] }
        }
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="relative z-10 flex h-full w-full items-center justify-center"
      >
        <svg
          viewBox="0 0 400 460"
          role="img"
          aria-label="Map of Nigeria with markers over major cities"
          className="h-full w-full drop-shadow-[0_30px_60px_rgba(5,46,22,0.45)]"
        >
          <defs>
            <linearGradient id="mapFill" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#16A34A" />
              <stop offset="100%" stopColor="#052E16" />
            </linearGradient>
          </defs>

          {/* Real Nigeria national boundary (see NIGERIA_PATH above for source) */}
          <path
            d={NIGERIA_PATH}
            fill="url(#mapFill)"
            stroke="rgba(255,255,255,0.35)"
            strokeWidth="2"
          />

          {/* Connection lines between pins */}
          <g stroke="#FACC15" strokeOpacity="0.5" strokeWidth="1.5" strokeDasharray="4 4">
            {pins.slice(1).map((p) => (
              <line
                key={p.label}
                x1={pins[0].x}
                y1={pins[0].y}
                x2={p.x}
                y2={p.y}
              />
            ))}
          </g>

          {/* Pins */}
          {pins.map((pin, i) => (
            <motion.g
              key={pin.label}
              animate={
                prefersReducedMotion
                  ? undefined
                  : { y: [0, -6, 0] }
              }
              transition={{
                duration: 2.4,
                repeat: Infinity,
                ease: "easeInOut",
                delay: i * 0.3,
              }}
            >
              <circle cx={pin.x} cy={pin.y} r="7" fill="#FACC15" />
              <circle
                cx={pin.x}
                cy={pin.y}
                r="12"
                fill="none"
                stroke="#FACC15"
                strokeOpacity="0.4"
                strokeWidth="2"
              />
              <title>{pin.label}</title>
            </motion.g>
          ))}
        </svg>
      </motion.div>
    </div>
  );
}