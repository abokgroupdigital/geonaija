import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { SCHEMA_PROBES, missingSchemaUpdates, pendingSchemaUpdates, type SchemaColumnRow } from "../lib/db-schema-check";

const all: SchemaColumnRow[] = [
  { table_name: "states", column_name: "populationYear" }, { table_name: "states", column_name: "governmentHousePhotoUrl" },
  { table_name: "local_government_areas", column_name: "name" },
];

test("every probe matches a real migration file that really creates that table or column", () => {
  for (const p of SCHEMA_PROBES) {
    const sql = fs.readFileSync(`prisma/migrations/${p.migration}/migration.sql`, "utf8");
    assert.ok(sql.includes("column" in p ? `"${p.column}"` : `"${p.table}"`), `${p.migration} does not mention ${"column" in p ? p.column : p.table}`);
  }
});

test("an up-to-date database reports nothing; each missing update is named once, with a readable label", () => {
  assert.deepEqual(missingSchemaUpdates(all), []);
  assert.deepEqual(missingSchemaUpdates(all.filter((r) => r.column_name !== "governmentHousePhotoUrl")).map((m) => m.migration), ["20261212000000_government_house_photo"]);
  assert.deepEqual(missingSchemaUpdates(all.filter((r) => r.table_name !== "local_government_areas")).map((m) => m.migration), ["20261211000000_state_geography"]);
  const none = missingSchemaUpdates([]);
  assert.deepEqual(none.map((m) => m.migration), ["20261211000000_state_geography", "20261212000000_government_house_photo"]);
  assert.match(none[0].label, /State geography/);
});

test("against the real (migrated) test database nothing is pending", async () => {
  assert.deepEqual(await pendingSchemaUpdates(), []);
});
