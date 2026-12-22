import type { MascotFocus } from "@/lib/auth-focus";

/**
 * The lightweight 2D explorer: the same character as plain SVG, used when WebGL is missing, the phone is very low-end, data saving is on,
 * or the 3D scene failed. No JavaScript animation: CSS (geo-naija-auth.css) moves the hands and head from the data attributes.
 */
export default function MascotLite({ focus = "idle", passwordVisible = false }: { focus?: MascotFocus; passwordVisible?: boolean }) {
  return (
    <div className="mascot-canvas" aria-hidden="true">
      <svg className="mascot-lite" viewBox="0 0 240 300" role="presentation" data-focus={focus} data-pw-visible={passwordVisible ? "true" : "false"}>
        <ellipse cx="120" cy="288" rx="62" ry="9" fill="#04140c" opacity=".35" />
        <g className="ml-body">
          <rect x="92" y="236" width="24" height="46" rx="10" fill="#22252A" /><rect x="124" y="236" width="24" height="46" rx="10" fill="#22252A" />
          <rect x="88" y="276" width="32" height="12" rx="6" fill="#633D26" /><rect x="120" y="276" width="32" height="12" rx="6" fill="#633D26" />
          <rect x="78" y="146" width="84" height="102" rx="34" fill="#176B43" />
          <rect x="118" y="152" width="4" height="86" rx="2" fill="#D4AF37" />
          <path d="M96 140 q24 18 48 0" stroke="#fff" strokeWidth="14" fill="none" strokeLinecap="round" />
          <path d="M80 150 L160 232" stroke="#754525" strokeWidth="7" />
          <rect x="146" y="204" width="44" height="40" rx="7" fill="#754525" /><rect x="150" y="204" width="36" height="14" rx="5" fill="#7C4D33" /><rect x="164" y="206" width="8" height="8" rx="2" fill="#D4AF37" />
          <rect x="172" y="176" width="9" height="34" rx="4" fill="#F3EAD3" transform="rotate(14 176 190)" />
        </g>
        <g className="ml-head">
          <circle cx="120" cy="98" r="44" fill="#9B6546" /><circle cx="76" cy="100" r="8" fill="#9B6546" /><circle cx="164" cy="100" r="8" fill="#9B6546" />
          <path d="M80 86 a40 36 0 0 1 80 0 z" fill="#171717" />
          <ellipse cx="120" cy="54" rx="34" ry="20" fill="#C8A468" /><ellipse cx="120" cy="68" rx="62" ry="9" fill="#C8A468" /><rect x="86" y="60" width="68" height="8" rx="3" fill="#0F4A2F" /><rect x="116" y="60" width="8" height="8" fill="#D4AF37" />
          <g className="ml-eyes"><ellipse cx="104" cy="98" rx="8" ry="9" fill="#fff" /><ellipse cx="136" cy="98" rx="8" ry="9" fill="#fff" /><circle cx="105" cy="99" r="4.5" fill="#171717" /><circle cx="137" cy="99" r="4.5" fill="#171717" /></g>
          <path d="M96 84 l16 2 M144 84 l-16 2" stroke="#171717" strokeWidth="3" strokeLinecap="round" />
          <path className="ml-mouth" d="M106 118 q14 12 28 0" stroke="#4A2418" strokeWidth="4" fill="none" strokeLinecap="round" />
        </g>
        {/* Arms are painted after the head so that, raised to cover the eyes, they are in front of the face. */}
        <g className="ml-arm ml-arm-l"><rect x="62" y="152" width="20" height="78" rx="10" fill="#176B43" /><circle cx="72" cy="236" r="12" fill="#9B6546" /></g>
        <g className="ml-arm ml-arm-r"><rect x="158" y="152" width="20" height="78" rx="10" fill="#176B43" /><circle cx="168" cy="236" r="12" fill="#9B6546" /></g>
      </svg>
    </div>
  );
}
