/**
 * Runs once when the Next.js server starts. It never blocks startup — it only prints a clear,
 * actionable message in the terminal if the database is not ready, instead of leaving you to
 * decode a Prisma runtime error in the browser.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;

  // AI and analytics configuration: reported first, so it is visible even when the database check below returns early.
  try {
    const { aiStartupReport } = await import("./lib/si/startup-check");
    const { resolveGaId } = await import("./lib/analytics");
    const ai = aiStartupReport();
    for (const l of ai.lines) {
      const log = l.level === "error" ? console.error : l.level === "warn" ? console.warn : console.log;
      log(`[GeoNaija] ${{ ok: "✓", warn: "⚠", error: "✖" }[l.level]} ${l.text}`);
    }
    const ga = resolveGaId(process.env.NEXT_PUBLIC_GA_ID);
    if (ga.warning) console.warn(`[GeoNaija] ⚠ ${ga.warning}`);
    const { devEnvWarnings } = await import("./lib/dev-env-check");
    for (const w of devEnvWarnings()) console.warn(`[GeoNaija] ⚠ ${w}`);
  } catch { /* diagnostics must never stop the server from starting */ }
  const { classifyDbError, DB_ADVICE } = await import("./lib/db-health");
  try {
    const { default: prisma } = await import("./lib/prisma");
    const rows = await prisma.$queryRaw<{ r: string | null }[]>`SELECT to_regclass('public.states')::text AS r`;
    if (!rows[0]?.r) {
      console.error(`\n[GeoNaija] ✖ ${DB_ADVICE.MISSING_TABLES}\n`);
      return;
    }
    const places = await prisma.$queryRaw<{ r: string | null }[]>`SELECT to_regclass('public.places')::text AS r`;
    if (!places[0]?.r) console.warn("\n[GeoNaija] ⚠ Photos are switched off: a database update is pending. Run `npm run db:migrate` to enable them.\n");
    const count = await prisma.state.count();
    if (count === 0) console.warn("\n[GeoNaija] ⚠ The states table is empty. Tables exist but hold no data. Run `npm run db:seed` to load the 37 states and the curriculum (safe to re-run), or `npm run db:doctor` for a full check.\n");
    else console.log(`[GeoNaija] ✓ Database ready (${count} states).`);
  } catch (e) {
    const issue = classifyDbError(e);
    console.error(`\n[GeoNaija] ✖ ${DB_ADVICE[issue === "NONE" ? "OTHER" : issue]}\n`);
  }
}
