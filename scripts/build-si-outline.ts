/**
 * Builds public/brand/nigeria-outline-{light,dark}.svg — a small, simplified SVG version of the real state boundaries in
 * public/data/nigeria-states.geojson (geoBoundaries, CC-BY 4.0), used as the cartographic background of the SI hero and cards.
 * Pre-computed and committed so no page reads the 800 KB GeoJSON at runtime.
 *   Run: npx tsx scripts/build-si-outline.ts
 */
import { readFileSync, writeFileSync } from "node:fs";

type Pt = [number, number];
const gj = JSON.parse(readFileSync("public/data/nigeria-states.geojson", "utf8")) as { features: { properties: { shapeName: string }; geometry: { type: string; coordinates: unknown } }[] };

function dp(pts: Pt[], eps: number): Pt[] {
  if (pts.length < 3) return pts;
  const [a, b] = [pts[0], pts[pts.length - 1]];
  let max = 0, idx = 0;
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1e-12;
  for (let i = 1; i < pts.length - 1; i++) { const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + b[0] * a[1] - b[1] * a[0]) / len; if (d > max) { max = d; idx = i; } }
  if (max <= eps) return [a, b];
  return [...dp(pts.slice(0, idx + 1), eps).slice(0, -1), ...dp(pts.slice(idx), eps)];
}

const rings: { name: string; ring: Pt[] }[] = [];
for (const f of gj.features) {
  const polys = f.geometry.type === "Polygon" ? [f.geometry.coordinates as Pt[][]] : (f.geometry.coordinates as Pt[][][]);
  for (const poly of polys) rings.push({ name: f.properties.shapeName, ring: poly[0] });
}
const all = rings.flatMap((r) => r.ring);
const lon0 = Math.min(...all.map((p) => p[0])), lon1 = Math.max(...all.map((p) => p[0]));
const lat0 = Math.min(...all.map((p) => p[1])), lat1 = Math.max(...all.map((p) => p[1]));
const k = Math.cos((((lat0 + lat1) / 2) * Math.PI) / 180); // equirectangular, corrected for latitude
const W = 1000, scale = W / ((lon1 - lon0) * k), H = Math.round((lat1 - lat0) * scale);
const proj = (p: Pt): Pt => [Math.round((p[0] - lon0) * k * scale * 10) / 10, Math.round((lat1 - p[1]) * scale * 10) / 10];

const paths = rings.map(({ ring }) => {
  const mid = Math.floor(ring.length / 2); // a closed ring has identical end points, so simplify its two halves separately
  const s = [...dp(ring.slice(0, mid + 1), 0.01).slice(0, -1), ...dp(ring.slice(mid), 0.01)];
  return "M" + s.map((p) => proj(p).join(" ")).join("L") + "Z";
});
// Major cities (real coordinates) used as small highlights.
const cities: [string, number, number][] = [["Abuja", 7.4898, 9.0579], ["Lagos", 3.3792, 6.5244], ["Kano", 8.5167, 12.0022], ["Port Harcourt", 7.0134, 4.8156], ["Enugu", 7.5, 6.4402], ["Maiduguri", 13.15, 11.8333], ["Sokoto", 5.2476, 13.0059]];
const cityPts = cities.map(([name, lon, lat]) => ({ name, x: proj([lon, lat])[0], y: proj([lon, lat])[1] }));
// Graticule every 2 degrees, with labels.
const meridians = [] as { label: string; x: number }[], parallels = [] as { label: string; y: number }[];
for (let lon = Math.ceil(lon0 / 2) * 2; lon <= lon1; lon += 2) meridians.push({ label: `${lon}°E`, x: proj([lon, lat0])[0] });
for (let lat = Math.ceil(lat0 / 2) * 2; lat <= lat1; lat += 2) parallels.push({ label: `${lat}°N`, y: proj([lon0, lat])[1] });

function svg(stroke: string, fill: string, grid: string, gold: string, label: string): string {
  const g = [
    ...meridians.map((m) => `<line x1="${m.x}" y1="0" x2="${m.x}" y2="${H}"/><text x="${m.x + 4}" y="${H - 6}">${m.label}</text>`),
    ...parallels.map((p) => `<line x1="0" y1="${p.y}" x2="${W}" y2="${p.y}"/><text x="6" y="${p.y - 4}">${p.label}</text>`),
  ].join("");
  const c = cityPts.map((p) => `<circle cx="${p.x}" cy="${p.y}" r="5" fill="${gold}"/><circle cx="${p.x}" cy="${p.y}" r="12" fill="none" stroke="${gold}" stroke-opacity=".45"/>`).join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}"><g stroke="${grid}" stroke-width="1" stroke-dasharray="2 7" fill="none">${g.replace(/<text/g, '<text fill="' + grid + '" stroke="none" font-family="monospace" font-size="13"')}</g><g fill="${fill}" stroke="${stroke}" stroke-width="1.4" stroke-linejoin="round">${paths.map((d) => `<path d="${d}"/>`).join("")}</g>${c}</svg>`;
}
// For the dark-green hero (light lines, gold city markers) and for light surfaces (green lines).
writeFileSync("public/brand/nigeria-outline-light.svg", svg("rgba(255,255,255,.55)", "rgba(255,255,255,.04)", "rgba(255,255,255,.28)", "#D4AF5A", "Outline of Nigeria with state boundaries"));
writeFileSync("public/brand/nigeria-outline-dark.svg", svg("rgba(10,92,54,.55)", "rgba(10,92,54,.05)", "rgba(10,92,54,.25)", "#B8902F", "Outline of Nigeria with state boundaries"));
console.log("paths", paths.length, "viewBox", W, H);
