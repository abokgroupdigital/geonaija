/**
 * Applies pending migrations WITHOUT the Prisma CLI engine — works through Supabase's pooler (port 6543 or 5432).
 *   npm run db:migrate            apply pending migrations
 *   npm run db:migrate -- --dry   only list what is pending
 *
 * Each migration runs in ONE transaction together with its _prisma_migrations record, so a failure
 * rolls back completely. Already-recorded migrations are never re-run, and nothing is ever dropped.
 */
import "dotenv/config";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Client } from "pg";
import { describeConnection } from "@/lib/db-doctor";

async function main() {
  const dry = process.argv.includes("--dry");
  const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
  const conn = describeConnection(url);
  if (!url || !conn) { console.error("✖ DATABASE_URL is not set."); process.exit(1); }
  console.log(`Database: ${conn.host}:${conn.port} (password hidden)`);

  const dir = path.join(process.cwd(), "prisma", "migrations");
  const local = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();

  const client = new Client({ connectionString: url, connectionTimeoutMillis: 15_000, query_timeout: 60_000 });
  await client.connect();
  try {
    const has = (await client.query(`select to_regclass('public._prisma_migrations') r`)).rows[0].r;
    if (!has) {
      console.error("✖ The _prisma_migrations table does not exist. Run `npm run db:doctor` first — this tool only applies NEW migrations on a database that already has history.");
      process.exit(1);
    }
    const done = new Set((await client.query(`select migration_name n from "_prisma_migrations" where finished_at is not null and rolled_back_at is null`)).rows.map((r) => r.n));
    const pending = local.filter((n) => !done.has(n));
    if (pending.length === 0) { console.log("✔ Nothing to apply — the database is up to date."); return; }
    console.log(`Pending: ${pending.join(", ")}`);
    if (dry) { console.log("(dry run — nothing applied)"); return; }

    for (const name of pending) {
      const sql = fs.readFileSync(path.join(dir, name, "migration.sql"));
      const checksum = crypto.createHash("sha256").update(sql).digest("hex");
      process.stdout.write(`Applying ${name} … `);
      try {
        await client.query("BEGIN");
        await client.query(sql.toString("utf8"));
        await client.query(
          `insert into "_prisma_migrations" (id, checksum, finished_at, migration_name, started_at, applied_steps_count) values ($1, $2, now(), $3, now(), 1)`,
          [crypto.randomUUID(), checksum, name],
        );
        await client.query("COMMIT");
        console.log("done");
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        console.log("FAILED (rolled back, nothing changed)");
        console.error(`  ${(e as Error).message}`);
        process.exit(1);
      }
    }
    console.log("✔ All pending migrations applied.");
  } finally {
    await client.end();
  }
}
main().catch((e) => { console.error("✖", e instanceof Error ? e.message : e); process.exit(1); });
