import { prisma } from "@/lib/prisma";

/**
 * Has the live database received the latest migrations? Vercel builds the code (and `prisma generate`s a client that expects the new
 * columns) but never runs migrations, so a deploy can get ahead of its database. Admin pages that read the `states` table then fail with
 * a bare "Something went wrong". This names the missing update and the command that fixes it instead.
 *
 * Add a probe here when a migration adds columns/tables that existing pages select. tests/db-schema-check.test.ts checks every probe
 * against its migration file, so a probe cannot drift from the SQL.
 */
export const SCHEMA_PROBES = [
  { migration: "20261211000000_state_geography", label: "State geography (LGAs, FAQs, sources)", table: "states", column: "populationYear" },
  { migration: "20261211000000_state_geography", label: "State geography (LGAs, FAQs, sources)", table: "local_government_areas" },
  { migration: "20261212000000_government_house_photo", label: "Government House photos", table: "states", column: "governmentHousePhotoUrl" },
] as const;

export interface SchemaColumnRow { table_name: string; column_name: string }

/** The labels of the updates that are missing, given the columns that exist. Pure, so it is testable without a database. */
export function missingSchemaUpdates(existing: SchemaColumnRow[]): { migration: string; label: string }[] {
  const out = new Map<string, string>();
  for (const p of SCHEMA_PROBES) {
    const present = "column" in p ? existing.some((r) => r.table_name === p.table && r.column_name === p.column) : existing.some((r) => r.table_name === p.table);
    if (!present) out.set(p.migration, p.label);
  }
  return [...out].map(([migration, label]) => ({ migration, label }));
}

/** Empty when the database is up to date. Also empty when the check itself fails (a database outage is reported by the page, not masked here). */
export async function pendingSchemaUpdates(): Promise<{ migration: string; label: string }[]> {
  try {
    const rows = await prisma.$queryRaw<SchemaColumnRow[]>`SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name IN ('states', 'local_government_areas')`;
    return missingSchemaUpdates(rows);
  } catch {
    return [];
  }
}
