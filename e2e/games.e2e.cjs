/**
 * Plays every GeoNaija game in a real headless Chrome and checks the home-page search → SI.
 *   BASE_URL=http://localhost:3000 CHROME_PATH="C:\Program Files\Google\Chrome\Application\chrome.exe" node e2e/games.e2e.cjs
 * Needs: npm i -D puppeteer-core   (uses your installed Chrome/Edge; nothing is downloaded)
 */
const puppeteer = require("puppeteer-core");
const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROME = process.env.CHROME_PATH;
const ARGS = (process.env.CHROME_ARGS || "").split(" ").filter(Boolean);

const results = [];
const ok = (name, cond, extra = "") => { results.push({ name, pass: !!cond, extra }); console.log(`${cond ? "PASS" : "FAIL"}  ${name}${extra ? "  — " + extra : ""}`); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const Z = 6, CENTER = [9.082, 8.6753];
const proj = (lat, lng) => { const s = 256 * 2 ** Z, r = Math.PI / 180; return [(lng + 180) / 360 * s, (1 - Math.log(Math.tan(lat * r) + 1 / Math.cos(lat * r)) / Math.PI) / 2 * s]; };
const inRing = (x, y, ring) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };

/** A point well inside the largest polygon of a feature (grid search maximising distance to the boundary). */
function innerPoint(feature) {
  const polys = feature.geometry.type === "Polygon" ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  const ring = polys.map((p) => p[0]).sort((a, b) => b.length - a.length)[0];
  const xs = ring.map((p) => p[0]), ys = ring.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let best = null, bestD = -1;
  for (let i = 1; i < 24; i++) for (let j = 1; j < 24; j++) {
    const x = x0 + ((x1 - x0) * i) / 24, y = y0 + ((y1 - y0) * j) / 24;
    if (!inRing(x, y, ring)) continue;
    let d = Infinity; for (const [px, py] of ring) d = Math.min(d, (px - x) ** 2 + (py - y) ** 2);
    if (d > bestD) { bestD = d; best = [x, y]; }
  }
  return best; // [lng, lat]
}

async function clickState(page, features, name) {
  const f = features.find((x) => x.properties.shapeName === name);
  if (!f) throw new Error("no feature for " + name);
  const [lng, lat] = innerPoint(f);
  const box = await (await page.$(".leaflet-container")).boundingBox();
  const [px, py] = proj(lat, lng), [cx, cy] = proj(...CENTER);
  const x = box.x + box.width / 2 + (px - cx), y = box.y + box.height / 2 + (py - cy);
  if (x < box.x || x > box.x + box.width || y < box.y || y > box.y + box.height) throw new Error(`${name} is outside the visible map (${Math.round(x)},${Math.round(y)})`);
  await page.mouse.click(x, y);
}
const text = (page, sel) => page.$eval(sel, (e) => e.textContent).catch(() => "");
const bodyText = (page) => page.evaluate(() => document.body.innerText);
async function waitText(page, re, ms = 8000) { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (re.test(await bodyText(page))) return true; await sleep(150); } return false; }
const clickByText = (page, tag, re) => page.evaluate((tag, src) => { const r = new RegExp(src, "i"); const el = [...document.querySelectorAll(tag)].find((e) => r.test(e.textContent || "") && !e.disabled); if (el) { el.click(); return true; } return false; }, tag, re.source);

(async () => {
  const browser = await puppeteer.launch({ executablePath: CHROME, args: ARGS, headless: "shell", defaultViewport: { width: 1280, height: 1000 } });
  const errors = [];
  const newPage = async (w = 1280, h = 1000) => {
    const p = await browser.newPage(); await p.setViewport({ width: w, height: h });
    p.on("pageerror", (e) => errors.push(`pageerror: ${e.message}`));
    p.on("response", (r) => { if (r.status() >= 400 && new URL(r.url()).origin === new URL(BASE).origin && !r.url().includes("/_vercel/") && !(r.status() === 503 && r.url().includes("/api/si/chat"))) errors.push(`HTTP ${r.status()} ${r.url()}`); });
    // Third-party hosts (analytics, fonts) can be unreachable on offline machines — not an app error.
    p.on("console", (m) => { if (m.type() === "error" && !/favicon|ERR_NAME_NOT_RESOLVED|ERR_INTERNET_DISCONNECTED|Failed to load resource/.test(m.text())) errors.push(`console: ${m.text().slice(0, 160)}`); });
    return p;
  };
  const geo = await (await fetch(BASE + "/data/nigeria-states.geojson")).json();
  const features = geo.features;
  ok("geojson has 37 unique states", new Set(features.map((f) => f.properties.shapeName)).size === 37);

  // ── Games hub ──
  let page = await newPage();
  await page.goto(BASE + "/games", { waitUntil: "networkidle0" });
  const hub = await bodyText(page);
  for (const g of ["Find the State", "Map Puzzle", "State Quiz", "GeoNaija Life"]) ok(`hub lists "${g}"`, hub.includes(g));
  const hrefs = await page.$$eval("a[href^='/games/']", (as) => as.map((a) => a.getAttribute("href")));
  for (const h of ["/games/find-state", "/games/puzzle", "/games/quiz", "/games/life"]) ok(`hub links to ${h}`, hrefs.includes(h));

  // ── Find the State ──
  page = await newPage();
  await page.goto(BASE + "/games/find-state", { waitUntil: "networkidle0" });
  await page.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /Start Game/.test(b.textContent) && !b.disabled), { timeout: 10000 });
  await clickByText(page, "button", /Start Game/);
  await page.waitForSelector(".leaflet-container path.leaflet-interactive", { timeout: 10000 });
  ok("find-state: map has 37 clickable states", (await page.$$(".leaflet-container path.leaflet-interactive")).length === 37, String((await page.$$(".leaflet-container path.leaflet-interactive")).length));
  ok("find-state: no tile images leak state names", (await page.$$(".leaflet-tile")).length === 0);
  const target = () => page.evaluate(() => { const l = [...document.querySelectorAll("span")].find((s) => s.textContent.trim() === "Find"); return l?.nextElementSibling?.textContent?.trim() || ""; });
  let t = await target();
  ok("find-state: a target state is shown", features.some((f) => f.properties.shapeName === t), t);
  await clickState(page, features, t);
  ok("find-state: correct click → 'Correct!'", await waitText(page, /Correct!/));
  ok("find-state: score becomes 1", /Score:\s*1/.test(await bodyText(page)));
  await waitText(page, /Find\s*\n?\s*\S/, 3000); await sleep(1200);
  let t2 = await target(); ok("find-state: next target differs", t2 && t2 !== t, `${t} → ${t2}`);
  let wrong = features.map((f) => f.properties.shapeName).find((n) => n !== t2);
  await clickState(page, features, wrong);
  ok("find-state: wrong click → 'Not quite'", await waitText(page, new RegExp("Not quite — that was " + t2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))));
  ok("find-state: lives drop to 2", ((await bodyText(page)).match(/Lives:\s*((?:❤️)*)/)?.[1].match(/❤️/g) || []).length === 2);
  for (let k = 0; k < 2; k++) {
    await sleep(1200);
    if (/Game over/.test(await bodyText(page))) break;
    const tt = await target(); const w = features.map((f) => f.properties.shapeName).find((n) => n !== tt);
    await clickState(page, features, w);
  }
  ok("find-state: game over after 3 lives, final score 1", (await waitText(page, /Game over!/, 4000)) && /1\s*\n?\s*states found/.test(await bodyText(page)));
  await clickByText(page, "button", /Play again/);
  ok("find-state: play again restarts", await waitText(page, /Score:\s*0/));
  ok("find-state: round timer counts down", await page.waitForFunction(() => /Lives/.test(document.body.innerText) && /\b1[0-4]s\b/.test(document.body.innerText), { timeout: 6000 }).then(() => true).catch(() => false));
  const livesBefore = ((await bodyText(page)).match(/❤️/g) || []).length;
  ok("find-state: running out of time costs a life", await page.waitForFunction((n) => (document.body.innerText.match(/❤️/g) || []).length === n - 1, { timeout: 20000 }, livesBefore).then(() => true).catch(() => false));

  // ── Puzzle ──
  page = await newPage();
  await page.goto(BASE + "/games/puzzle", { waitUntil: "networkidle0" });
  await page.waitForSelector(".leaflet-container path.leaflet-interactive", { timeout: 10000 });
  const pieces = () => page.$$eval("div.overflow-y-auto button", (bs) => bs.map((b) => b.textContent.trim()));
  let ps = await pieces();
  ok("puzzle: 37 pieces listed, 37 states on map", ps.length === 37 && (await page.$$(".leaflet-container path.leaflet-interactive")).length === 37, `${ps.length}`);
  ok("puzzle: no tile images leak state names", (await page.$$(".leaflet-tile")).length === 0);
  await clickState(page, features, ps[0]);
  ok("puzzle: clicking map without choosing a piece explains what to do", await waitText(page, /Pick a state name from the list first/, 3000));
  const clickPiece = (n) => page.evaluate((n) => { const b = [...document.querySelectorAll("div.overflow-y-auto button")].find((x) => x.textContent.trim() === n); b?.click(); }, n);
  await clickPiece(ps[0]);
  ok("puzzle: selecting a piece is shown", await waitText(page, new RegExp("Selected: " + ps[0].replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))));
  const other = features.map((f) => f.properties.shapeName).find((n) => n !== ps[0]);
  await clickState(page, features, other);
  ok("puzzle: wrong placement → mistake counted", (await waitText(page, /Not that one/)) && /Mistakes:\s*1/.test(await bodyText(page)));
  await clickState(page, features, ps[0]);
  ok("puzzle: correct placement → 1 / 37 placed", (await waitText(page, /Placed:\s*1 \/ 37/)) && !(await pieces()).includes(ps[0]));
  for (let guard = 0; guard < 40; guard++) {
    const left = await pieces(); if (!left.length) break;
    await clickPiece(left[0]); await sleep(60); await clickState(page, features, left[0]); await sleep(60);
  }
  ok("puzzle: all 37 placed → 'Puzzle complete!'", await waitText(page, /Puzzle complete!/, 6000), (await bodyText(page)).match(/Placed:[^\n]*/)?.[0]);
  await clickByText(page, "button", /Play again/);
  ok("puzzle: play again resets", (await waitText(page, /Placed:\s*0 \/ 37/)) && (await pieces()).length === 37);

  // ── Quiz ──
  page = await newPage();
  await page.goto(BASE + "/games/quiz", { waitUntil: "networkidle0" });
  let correctSeen = 0, wrongSeen = 0;
  for (let q = 1; q <= 10; q++) {
    ok(`quiz: question ${q}/10 shown`, await waitText(page, new RegExp(`Question ${q} of 10`), 4000));
    const opts = await page.$$eval("div.flex-col.gap-2\\.5 button", (bs) => bs.map((b) => b.textContent.trim()));
    if (q === 1) ok("quiz: 4 distinct options", opts.length === 4 && new Set(opts).size === 4, opts.join(" | "));
    await page.evaluate(() => document.querySelector("div.flex-col.gap-2\\.5 button")?.click());
    const fb = await bodyText(page);
    if (/Correct!/.test(fb)) correctSeen++; else if (/Not quite —/.test(fb)) wrongSeen++;
    ok(`quiz: feedback + explanation after answering ${q}`, /Correct!|Not quite —/.test(fb));
    await clickByText(page, "button", /Next Question|See results/);
  }
  ok("quiz: final score shown", await waitText(page, /Quiz complete!/) && new RegExp(`${correctSeen} / 10`).test(await bodyText(page)), `score ${correctSeen}/10`);
  await clickByText(page, "button", /Play again/);
  ok("quiz: play again loads a fresh set", await waitText(page, /Question 1 of 10/, 6000));

  // ── GeoNaija Life ──
  page = await newPage();
  await page.goto(BASE + "/games/life", { waitUntil: "networkidle0" });
  for (let r = 1; r <= 10; r++) {
    ok(`life: round ${r}/10 shown`, await waitText(page, new RegExp(`Round ${r} of 10`), 4000));
    await page.evaluate(() => document.querySelector("div.sm\\:grid-cols-2 button")?.click());
    const fb = await bodyText(page);
    const greens = (await page.$$("div.sm\\:grid-cols-2 button.border-primary")).length;
    if (r === 1) ok("life: exactly one option is revealed as correct", greens === 1, String(greens));
    ok(`life: feedback + explanation after round ${r}`, /Correct!|Not quite — it's /.test(fb));
    await clickByText(page, "button", /^Next$|See my rank/);
  }
  ok("life: shows a rank and score", (await waitText(page, /Your Life rank/)) && /life points/.test(await bodyText(page)));

  // ── Home search → SI ──
  page = await newPage();
  await page.goto(BASE + "/", { waitUntil: "networkidle0" });
  ok("home: renders hero", /Explore all 36 States/.test(await bodyText(page)));
  await page.type("input[aria-label='Ask GeoNaija SI about Nigeria']", "Tell me about Kaduna");
  await Promise.all([page.waitForFunction(() => location.pathname === "/si", { timeout: 10000 }), page.keyboard.press("Enter")]);
  ok("home: search submits to /si with the query", /q=Tell(%20|\+)me/.test(page.url()), page.url());
  ok("SI page: shows GeoNaija SI heading", await waitText(page, /GeoNaija SI/));
  ok("SI page: the query was asked and a graceful answer/notice appears", await waitText(page, /not configured|Kaduna/i, 10000));
  ok("/ai redirects to /si", await (async () => { const p = await newPage(); await p.goto(BASE + "/ai", { waitUntil: "networkidle0" }); return new URL(p.url()).pathname === "/si"; })());

  // ── Mobile layout: no sideways scrolling on any game page ──
  for (const path of ["/games", "/games/find-state", "/games/puzzle", "/games/quiz", "/games/life", "/si"]) {
    const m = await newPage(375, 800);
    await m.goto(BASE + path, { waitUntil: "networkidle0" });
    ok(`mobile 375px: ${path} has no horizontal overflow`, await m.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  }

  ok("no page errors / console errors during the whole run", errors.length === 0, errors.slice(0, 5).join(" || "));
  await browser.close();
  const failed = results.filter((r) => !r.pass);
  console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error("E2E CRASH:", e.message); process.exit(2); });
