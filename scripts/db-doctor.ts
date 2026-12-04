/* Read-only database check. Never writes, never calls the Prisma CLI engine, never prints your password.
 *   npm run db:doctor
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { compareSchema, describeConnection, parseSchema, type LiveDb } from "@/lib/db-doctor";

const ok = (m: string) => console.log(`  ✔ ${m}`);
const bad = (m: string) => console.log(`  ✖ ${m}`);
const warn = (m: string) => console.log(`  ⚠ ${m}`);

async function main() {
  console.log("\nGeoNaija database doctor (read-only)\n");
  const url = process.env.DATABASE_URL;
  const conn = describeConnection(url);
  if (!conn) { bad("DATABASE_URL is not set. Create a .env file in the project folder (see .env.example)."); process.exit(1); }
  console.log(`Connection: host=${conn.host} port=${conn.port} user=${conn.user} database=${conn.database} (password hidden)`);
  conn.hints.forEach((h) => warn(h));

  const client = new Client({ connectionString: url, connectionTimeoutMillis: 15_000, statement_timeout: 20_000, query_timeout: 20_000 });
  const t0 = Date.now();
  try { await client.connect(); }
  catch (e) {
    bad(`Could not connect within 15 s: ${(e as Error).message}`);
    console.log("\n  This is why Prisma commands seem to 'hang'. Check the hints above, your internet/VPN, and the host/port/user in DATABASE_URL.");
    process.exit(1);
  }
  ok(`Connected in ${Date.now() - t0} ms`);
  const info = (await client.query("select current_database() db, current_user usr, version() v")).rows[0];
  ok(`Database "${info.db}" as "${info.usr}" — ${String(info.v).split(",")[0]}`);

  // ── Live structure ──
  const columns = (await client.query(`select table_name t, column_name c, udt_name u, is_nullable n from information_schema.columns where table_schema='public'`)).rows.map((r) => ({ table: r.t, column: r.c, udt: r.u, nullable: r.n === "YES" }));
  const enumRows = (await client.query(`select t.typname n, e.enumlabel l from pg_type t join pg_enum e on e.enumtypid=t.oid join pg_namespace s on s.oid=t.typnamespace where s.nspname='public' order by e.enumsortorder`)).rows;
  const enums: Record<string, string[]> = {};
  for (const r of enumRows) (enums[r.n] ??= []).push(r.l);
  const indexes = (await client.query(`select c.relname t, i.indisunique u, i.indisprimary p, array(select a.attname::text from unnest(i.indkey) with ordinality k(attnum, ord) join pg_attribute a on a.attrelid=c.oid and a.attnum=k.attnum order by k.ord) cols from pg_index i join pg_class c on c.oid=i.indrelid join pg_namespace s on s.oid=c.relnamespace where s.nspname='public'`)).rows.map((r) => ({ table: r.t, unique: r.u, primary: r.p, cols: r.cols as string[] }));
  const fks = (await client.query(`select c.relname t, rc.relname rt, array(select a.attname::text from unnest(k.conkey) x join pg_attribute a on a.attrelid=k.conrelid and a.attnum=x) cols, array(select a.attname::text from unnest(k.confkey) x join pg_attribute a on a.attrelid=k.confrelid and a.attnum=x) rcols from pg_constraint k join pg_class c on c.oid=k.conrelid join pg_class rc on rc.oid=k.confrelid join pg_namespace s on s.oid=c.relnamespace where k.contype='f' and s.nspname='public'`)).rows.map((r) => ({ table: r.t, cols: r.cols as string[], refTable: r.rt, refCols: r.rcols as string[] }));
  const live: LiveDb = { columns, enums, indexes, fks };

  // ── Schema comparison ──
  console.log("\nSchema vs prisma/schema.prisma");
  const schema = parseSchema(fs.readFileSync(path.join(process.cwd(), "prisma", "schema.prisma"), "utf8"));
  const tables = new Set(columns.map((c) => c.table));
  const expected = schema.models.map((m) => m.table);
  const missingTables = expected.filter((t) => !tables.has(t));
  if (missingTables.length) bad(`Missing tables (${missingTables.length}): ${missingTables.join(", ")}`); else ok(`All ${expected.length} expected tables exist`);
  const findings = compareSchema(schema, live);
  const errors = findings.filter((f) => f.severity === "ERROR" && !f.message.startsWith("Table "));
  for (const f of errors) { bad(f.message); if (f.fix) console.log(`      suggested fix (review first, do not run blindly): ${f.fix}`); }
  for (const f of findings.filter((x) => x.severity === "WARN")) warn(f.message);
  if (errors.length === 0 && missingTables.length === 0) ok("Columns, types, enums, keys, unique constraints and foreign keys all match schema.prisma");

  // ── Migration history ──
  console.log("\nMigration history");
  const dirs = fs.readdirSync(path.join(process.cwd(), "prisma", "migrations"), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
  if (!tables.has("_prisma_migrations")) warn("_prisma_migrations table not found (Prisma can't see applied migrations)");
  else {
    const rows = (await client.query(`select migration_name n, checksum c, finished_at f from "_prisma_migrations" order by migration_name`)).rows;
    const crypto = await import("node:crypto");
    for (const d of dirs) {
      const file = path.join(process.cwd(), "prisma", "migrations", d, "migration.sql");
      const sum = crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
      const r = rows.find((x) => x.n === d);
      if (!r) bad(`${d}: not recorded in _prisma_migrations`);
      else if (r.c !== sum) warn(`${d}: recorded checksum differs from the local file (the file was edited after being applied, or CRLF line endings changed it)`);
      else ok(`${d}: recorded, checksum matches`);
    }
    for (const r of rows) if (!dirs.includes(r.n)) warn(`${r.n}: recorded in the database but there is no local folder`);
  }

  // ── Data ──
  console.log("\nData");
  const count = async (t: string) => (tables.has(t) ? Number((await client.query(`select count(*)::int c from "${t}"`)).rows[0].c) : null);
  const states = await count("states"), resources = await count("resources"), curriculum = await count("CurriculumTopic");
  console.log(`  states: ${states}   resources: ${resources}   curriculum topics: ${curriculum}`);
  if (states === 0) bad("The states table is EMPTY. The tables exist but no data was loaded — run:  npm run db:seed");
  else if (states !== null && states < 37) warn(`Only ${states} of 37 states are loaded — run:  npm run db:seed`);
  else if (states !== null) ok("All 37 states are loaded");

  // ── Can the app's own columns be read? ──
  if (states) {
    try { await client.query(`select id, name, capital, "geopoliticalZone", "governorName", "governorPhotoUrl", "touristAttractions", "updatedAt" from states limit 1`); ok("A state record can be read with the columns the app uses"); }
    catch (e) { bad(`Reading a state failed: ${(e as Error).message}`); }
  }
  await client.end();
  console.log(errors.length || missingTables.length || states === 0 ? "\nResult: problems found — fix the ✖ items above, then run `npm run db:doctor` again.\n" : "\nResult: database looks healthy.\n");
}
main().catch((e) => { console.error("Doctor crashed:", e instanceof Error ? e.message : e); process.exit(2); });
