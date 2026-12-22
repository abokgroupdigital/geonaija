import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { compareSchema, describeConnection, parseSchema, type LiveDb } from "@/lib/db-doctor";
import { classifyDbError } from "@/lib/db-health";

const real = parseSchema(fs.readFileSync("prisma/schema.prisma", "utf8"));

test("parseSchema reads the real schema: 37 models, enums, keys, uniques, foreign keys", () => {
  assert.equal(real.models.length, 37);
  assert.deepEqual(real.models.find((m) => m.name === "State")!.pk, ["id"]);
  assert.equal(real.models.find((m) => m.name === "State")!.table, "states");
  assert.ok(real.models.find((m) => m.name === "ContactMessage")!.table === "ContactMessage"); // unmapped model keeps its name
  assert.ok(real.models.find((m) => m.name === "Profile")!.uniques.some((u) => u.join() === "clerkId"));
  assert.ok(real.models.find((m) => m.name === "MasteryRecord")!.uniques.some((u) => u.join() === "userId,subject,topic"));
  assert.ok(real.models.find((m) => m.name === "Resource")!.fks.some((f) => f.refTable === "states" && f.cols.join() === "stateId"));
  assert.deepEqual(real.enums.UserRole, ["STUDENT", "TEACHER", "RESEARCHER", "INSTITUTION", "ADMIN"]);
  assert.ok(real.enums.CurriculumLevel.includes("SS3"));
});

/** Builds a "perfect" live database from the schema itself, so tests can then damage it. */
function perfectLive(): LiveDb {
  const udt = (t: string, isEnum: boolean) => (isEnum ? t.toLowerCase() : ({ String: "text", Int: "int4", Float: "float8", Boolean: "bool", DateTime: "timestamp", Json: "jsonb" } as Record<string, string>)[t]);
  const columns = real.models.flatMap((m) => m.fields.map((f) => ({ table: m.table, column: f.column, udt: f.list ? `_${udt(f.type, f.isEnum)}` : udt(f.type, f.isEnum), nullable: f.optional || f.list })));
  const indexes = real.models.flatMap((m) => [{ table: m.table, unique: true, primary: true, cols: m.pk }, ...m.uniques.map((u) => ({ table: m.table, unique: true, primary: false, cols: u })), ...m.indexes.map((i) => ({ table: m.table, unique: false, primary: false, cols: i }))]);
  const fks = real.models.flatMap((m) => m.fks.map((f) => ({ table: m.table, cols: f.cols, refTable: f.refTable, refCols: f.refCols })));
  return { columns, enums: structuredClone(real.enums), indexes, fks };
}

test("a database that matches schema.prisma produces no findings", () => {
  assert.deepEqual(compareSchema(real, perfectLive()), []);
});

test("every kind of damage is detected, and nothing is auto-fixed", () => {
  const live = perfectLive();
  live.columns = live.columns.filter((c) => !(c.table === "states" && c.column === "governorPhotoUrl")); // missing column
  live.columns.find((c) => c.table === "states" && c.column === "population")!.udt = "int8"; // wrong type
  live.columns.find((c) => c.table === "states" && c.column === "capital")!.nullable = true; // nullability drift
  live.columns = live.columns.filter((c) => c.table !== "audit_logs"); // missing table
  live.indexes = live.indexes.filter((i) => !(i.table === "profiles" && i.cols.join() === "clerkId")); // missing unique
  live.fks = live.fks.filter((f) => f.table !== "mastery_records"); // missing FK
  live.enums.UserRole = ["STUDENT"]; // enum values missing
  delete live.enums.CurriculumTerm; // enum missing
  const msgs = compareSchema(real, live).map((f) => f.message).join("\n");
  for (const needle of ['states.governorPhotoUrl column is missing', 'states.population has type "int8"', "states.capital allows NULL", 'Table "audit_logs"', "profiles is missing a UNIQUE constraint on (clerkId)", "mastery_records is missing the foreign key", "missing value 'ADMIN'", 'Enum type "CurriculumTerm" is missing']) assert.ok(msgs.includes(needle), needle);
  const fix = compareSchema(real, live).find((f) => f.message.includes("CurriculumTerm"))!.fix!;
  assert.match(fix, /CREATE TYPE "CurriculumTerm" AS ENUM \('FIRST', 'SECOND', 'THIRD'\)/);
});

test("connection description never leaks the password and gives Supabase hints", () => {
  const c = describeConnection("postgresql://postgres.abcdefgh:SuperSecret!@aws-0-us-east-1.pooler.supabase.com:6543/postgres?pgbouncer=true")!;
  assert.equal(JSON.stringify(c).includes("SuperSecret"), false);
  assert.equal(c.user, "postgres.abcdefgh"); assert.equal(c.port, "6543");
  assert.ok(c.hints.some((h) => /6543/.test(h)));
  assert.ok(describeConnection("postgresql://postgres:pw@aws-0-us-east-1.pooler.supabase.com:5432/postgres")!.hints.some((h) => /postgres\.<project-ref>/.test(h)));
  assert.ok(describeConnection("postgresql://postgres:pw@db.abcdefgh.supabase.co:5432/postgres")!.hints.some((h) => /IPv6/.test(h)));
  assert.ok(describeConnection("not a url")!.hints[0].includes("not a valid URL"));
  assert.equal(describeConnection(undefined), null);
});

test("database errors are classified into actionable categories", () => {
  assert.equal(classifyDbError(Object.assign(new Error("The table `public.states` does not exist in the current database."), { code: "P2021" })), "MISSING_TABLES");
  assert.equal(classifyDbError(new Error("DatabaseNotReachable")), "UNREACHABLE");
  assert.equal(classifyDbError(new Error("connect ECONNREFUSED 127.0.0.1:5432")), "UNREACHABLE");
  assert.equal(classifyDbError(new Error("DATABASE_URL is not set. Create a .env")), "NO_URL");
  assert.equal(classifyDbError(new Error("something else")), "OTHER");
});
