import { parabolaGeometry, polynomialLabel } from "@/lib/si/teaching/quadratic";
import type { FigureBlock } from "@/lib/si/blocks";

/** Draws a worked quadratic example from its three numbers. Pure SVG elements: no model-written markup is ever rendered. */
export default function ParabolaFigure({ fig }: { fig: FigureBlock }) {
  const g = parabolaGeometry(fig.a, fig.b, fig.c);
  if (!g) return null;
  const eq = `y = ${polynomialLabel(fig.a, fig.b, fig.c)}`;
  const halo = { paintOrder: "stroke" as const, stroke: "var(--color-si-surface, #fff)", strokeWidth: 3.5, strokeLinejoin: "round" as const };
  return (
    <figure className="mt-3 max-w-md rounded-xl border border-si-line bg-si-surface p-3">
      <svg viewBox={`0 0 ${g.width} ${g.height}`} role="img" aria-label={fig.alt} className="h-auto w-full">
        <line x1="0" x2={g.width} y1={g.xAxisY} y2={g.xAxisY} stroke="currentColor" strokeOpacity="0.35" className="text-si-ink" />
        {g.yAxisX !== null && <line y1="0" y2={g.height} x1={g.yAxisX} x2={g.yAxisX} stroke="currentColor" strokeOpacity="0.35" className="text-si-ink" />}
        <path d={g.path} fill="none" strokeWidth="2.5" stroke="#1f7a4d" />
        {g.roots.map((r) => (<g key={r.label}><circle cx={r.x} cy={r.y} r="4.5" fill="#d4af5a" stroke="#0a2a1c" /><text x={r.x} y={r.y + (fig.a > 0 ? -10 : 18)} textAnchor="middle" fontSize="11" fill="currentColor" style={halo} className="text-si-ink">{r.label}</text></g>))}
        <circle cx={g.vertex.x} cy={g.vertex.y} r="4" fill="#0a2a1c" />
        {g.vertex.label && <text x={g.vertex.x} y={g.vertex.y + (fig.a > 0 ? 18 : -9)} textAnchor="middle" fontSize="11" fill="currentColor" style={halo} className="text-si-ink">{g.vertex.label}</text>}
      </svg>
      <figcaption className="mt-1 text-center text-xs text-si-muted">{fig.title}: {eq}.{g.roots.length > 0 ? " Gold dots: where the curve meets the x-axis (the roots)." : " The curve never meets the x-axis, so there are no real roots."}</figcaption>
    </figure>
  );
}
