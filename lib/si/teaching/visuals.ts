import { F, solveQuadratic } from "./math";

/**
 * Diagrams are drawn by code from NUMBERS ONLY (the model may request one, but never supplies markup), so a diagram
 * cannot carry script or links and costs no AI call. The browser shows it through <img>, which never runs scripts.
 */
export interface DiagramBlock { type: "diagram"; alt: string; svg: string }

const n = (x: number) => (Math.abs(x) < 1e-9 ? 0 : Math.round(x * 100) / 100);
const fmt = (x: number) => String(n(x));

export function parabolaDiagram(a: number, b: number, c: number): DiagramBlock | null {
  if (![a, b, c].every((v) => Number.isFinite(v) && Math.abs(v) <= 1000) || a === 0) return null;
  const toF = (v: number) => { const s = String(v); const m = /^-?\d+(?:\.\d+)?$/.test(s) ? s : null; return m ? F(BigInt(Math.round(v * 1000)), BigInt(1000)) : null; };
  const fa = toF(a), fb = toF(b), fc = toF(c); if (!fa || !fb || !fc) return null;
  const facts = solveQuadratic(fa, fb, fc);
  const vx = -b / (2 * a), vy = c - (b * b) / (4 * a);
  const real = facts.kind !== "complex";
  const roots = real ? (facts.kind === "repeated" ? [vx] : [(-b + Math.sqrt(b * b - 4 * a * c)) / (2 * a), (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a)]) : [];
  const xs = [vx, 0, ...roots]; const span = Math.max(2, Math.max(...xs) - Math.min(...xs));
  const x0 = Math.min(...xs) - span * 0.35, x1 = Math.max(...xs) + span * 0.35;
  const f = (x: number) => a * x * x + b * x + c;
  const samples = Array.from({ length: 81 }, (_, i) => { const x = x0 + ((x1 - x0) * i) / 80; return [x, f(x)] as const; });
  const ys = [...samples.map((s) => s[1]).filter((y) => Math.abs(y) < 1e6), 0, vy];
  let y0 = Math.min(...ys), y1 = Math.max(...ys);
  // keep the shape readable: cap how far the arms may run
  const cap = Math.max(Math.abs(vy), 1) * 6 + Math.abs(c) * 2 + 4; y0 = Math.max(y0, -cap); y1 = Math.min(y1, cap);
  if (y1 - y0 < 2) { y0 -= 1; y1 += 1; }
  const W = 420, H = 300, L = 44, R = 14, T = 16, B = 28;
  const sx = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R);
  const sy = (y: number) => T + (1 - (y - y0) / (y1 - y0)) * (H - T - B);
  const pts = samples.filter(([, y]) => y >= y0 - 1 && y <= y1 + 1).map(([x, y]) => `${n(sx(x))},${n(sy(Math.min(Math.max(y, y0), y1)))}`).join(" ");
  const axisY = sy(0) >= T && sy(0) <= H - B ? sy(0) : H - B, axisX = sx(0) >= L && sx(0) <= W - R ? sx(0) : L;
  const lab = (x: number, y: number, t: string, anchor = "middle") => `<text x="${n(x)}" y="${n(y)}" font-size="11" text-anchor="${anchor}" fill="#334155" font-family="system-ui,sans-serif">${t}</text>`;
  const dots = roots.map((r) => `<circle cx="${n(sx(r))}" cy="${n(sy(0))}" r="4" fill="#047857"/>${lab(sx(r), sy(0) + 16, `x = ${fmt(r)}`)}`).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img">`
    + `<rect width="${W}" height="${H}" rx="10" fill="#ffffff"/>`
    + `<line x1="${L}" y1="${n(axisY)}" x2="${W - R}" y2="${n(axisY)}" stroke="#94a3b8" stroke-width="1.2"/>`
    + `<line x1="${n(axisX)}" y1="${T}" x2="${n(axisX)}" y2="${H - B}" stroke="#94a3b8" stroke-width="1.2"/>`
    + `<polyline points="${pts}" fill="none" stroke="#0f766e" stroke-width="2.4" stroke-linejoin="round"/>`
    + dots
    + `<circle cx="${n(sx(vx))}" cy="${n(sy(Math.min(Math.max(vy, y0), y1)))}" r="4" fill="#b45309"/>`
    + lab(Math.min(Math.max(sx(vx), 70), W - 70), sy(vy) + (a > 0 ? 18 : -10), `vertex (${fmt(vx)}, ${fmt(vy)})`)
    + lab(W / 2, H - 8, "x") + lab(14, H / 2, "y")
    + `</svg>`;
  const rootText = real ? (roots.length === 1 ? `touches the x-axis at x = ${fmt(roots[0])}` : `crosses the x-axis at x = ${fmt(Math.min(...roots))} and x = ${fmt(Math.max(...roots))}`) : "does not cross the x-axis (the roots are complex)";
  return { type: "diagram", alt: `Graph of y = ${a}x² + ${b}x + ${c}: a parabola opening ${a > 0 ? "upwards" : "downwards"} with vertex (${fmt(vx)}, ${fmt(vy)}) that ${rootText}.`.replace(/\+ -/g, "- "), svg };
}
