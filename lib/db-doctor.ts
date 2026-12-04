/**
 * Pure logic for the database doctor: parse prisma/schema.prisma and compare it with what a live
 * PostgreSQL database actually contains. No I/O here, so it is fully unit-tested.
 */
export interface SField { name: string; column: string; type: string; list: boolean; optional: boolean; isEnum: boolean }
export interface SModel { name: string; table: string; fields: SField[]; pk: string[]; uniques: string[][]; indexes: string[][]; fks: { cols: string[]; refTable: string; refCols: string[] }[] }
export interface Schema { enums: Record<string, string[]>; models: SModel[] }

const SCALARS = new Set(["String", "Int", "Float", "Boolean", "DateTime", "Json", "BigInt", "Decimal", "Bytes"]);
const PG_UDT: Record<string, string> = { String: "text", Int: "int4", Float: "float8", Boolean: "bool", DateTime: "timestamp", Json: "jsonb", BigInt: "int8", Decimal: "numeric", Bytes: "bytea" };

export function parseSchema(text: string): Schema {
  const enums: Record<string, string[]> = {};
  for (const m of text.matchAll(/^enum (\w+) \{([^}]*)\}/gm)) enums[m[1]] = m[2].split("\n").map((l) => l.replace(/\/\/.*/, "").trim()).filter(Boolean).map((l) => l.split(/\s+/)[0]);

  const raw = [...text.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)].map((m) => ({ name: m[1], body: m[2] }));
  const tableOf: Record<string, string> = {};
  for (const r of raw) tableOf[r.name] = r.body.match(/@@map\("([^"]+)"\)/)?.[1] ?? r.name;

  const models: SModel[] = raw.map(({ name, body }) => {
    const fields: SField[] = []; const uniques: string[][] = []; const indexes: string[][] = []; const fks: SModel["fks"] = []; let pk: string[] = [];
    const colOf = (f: string) => fields.find((x) => x.name === f)?.column ?? f;
    const pending: (() => void)[] = [];
    for (const line of body.split("\n")) {
      const l = line.replace(/\/\/.*/, "").trim();
      if (!l) continue;
      if (l.startsWith("@@")) {
        const cols = (l.match(/\[([^\]]*)\]/)?.[1] ?? "").split(",").map((c) => c.trim()).filter(Boolean);
        if (l.startsWith("@@unique")) pending.push(() => uniques.push(cols.map(colOf)));
        else if (l.startsWith("@@index")) pending.push(() => indexes.push(cols.map(colOf)));
        else if (l.startsWith("@@id")) pending.push(() => (pk = cols.map(colOf)));
        continue;
      }
      const m = l.match(/^(\w+)\s+(\w+)(\[\])?(\?)?\s*(.*)$/);
      if (!m) continue;
      const [, fname, ftype, list, opt, rest] = m;
      if (tableOf[ftype]) { // relation field → maybe owns a foreign key
        const rel = rest.match(/@relation\([^)]*fields:\s*\[([^\]]*)\][^)]*references:\s*\[([^\]]*)\]/);
        if (rel) { const lf = rel[1].split(",").map((s) => s.trim()), rf = rel[2].split(",").map((s) => s.trim()); pending.push(() => fks.push({ cols: lf.map(colOf), refTable: tableOf[ftype], refCols: rf })); }
        continue;
      }
      if (!SCALARS.has(ftype) && !enums[ftype]) continue;
      const column = rest.match(/@map\("([^"]+)"\)/)?.[1] ?? fname;
      fields.push({ name: fname, column, type: ftype, list: !!list, optional: !!opt, isEnum: !!enums[ftype] });
      if (/@id\b/.test(rest)) pk = [column];
      if (/@unique\b/.test(rest)) uniques.push([column]);
    }
    pending.forEach((f) => f());
    return { name, table: tableOf[name], fields, pk, uniques, indexes, fks };
  });
  return { enums, models };
}

export interface LiveColumn { table: string; column: string; udt: string; nullable: boolean }
export interface LiveDb {
  columns: LiveColumn[];
  enums: Record<string, string[]>;
  /** index/constraint column sets per table */
  indexes: { table: string; unique: boolean; primary: boolean; cols: string[] }[];
  fks: { table: string; cols: string[]; refTable: string; refCols: string[] }[];
}

export interface Finding { severity: "ERROR" | "WARN"; message: string; fix?: string }

const udtFor = (f: SField) => (f.isEnum ? f.type.toLowerCase() : PG_UDT[f.type]) ;
const sameSet = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join("|") === [...b].sort().join("|");

/** Compares schema.prisma with the live database. Only ever *describes* problems — never changes anything. */
export function compareSchema(schema: Schema, live: LiveDb): Finding[] {
  const out: Finding[] = [];
  const liveEnums = Object.fromEntries(Object.entries(live.enums).map(([k, v]) => [k.toLowerCase(), v]));
  for (const [name, values] of Object.entries(schema.enums)) {
    const have = liveEnums[name.toLowerCase()];
    if (!have) out.push({ severity: "ERROR", message: `Enum type "${name}" is missing`, fix: `CREATE TYPE "${name}" AS ENUM (${values.map((v) => `'${v}'`).join(", ")});` });
    else for (const v of values) if (!have.includes(v)) out.push({ severity: "ERROR", message: `Enum "${name}" is missing value '${v}'`, fix: `ALTER TYPE "${name}" ADD VALUE '${v}';` });
  }
  for (const m of schema.models) {
    const cols = live.columns.filter((c) => c.table === m.table);
    if (cols.length === 0) { out.push({ severity: "ERROR", message: `Table "${m.table}" (model ${m.name}) is missing` }); continue; }
    for (const f of m.fields) {
      const c = cols.find((x) => x.column === f.column);
      if (!c) { out.push({ severity: "ERROR", message: `${m.table}.${f.column} column is missing`, fix: `ALTER TABLE "${m.table}" ADD COLUMN "${f.column}" <type>${!f.optional && !f.list ? " /* required: add a DEFAULT or backfill first */" : ""};  -- ${f.type}${f.list ? "[]" : ""}${f.optional ? "?" : ""}` }); continue; }
      const want = f.list ? `_${udtFor(f)}` : udtFor(f);
      if (c.udt.toLowerCase() !== want.toLowerCase()) out.push({ severity: "ERROR", message: `${m.table}.${f.column} has type "${c.udt}" but schema.prisma expects "${want}"` });
      if (!f.list && !f.optional && c.nullable) out.push({ severity: "WARN", message: `${m.table}.${f.column} allows NULL but schema.prisma says it is required` });
      if (!f.list && f.optional && !c.nullable) out.push({ severity: "WARN", message: `${m.table}.${f.column} is NOT NULL but schema.prisma says it is optional` });
    }
    const known = new Set(m.fields.map((f) => f.column));
    for (const c of cols) if (!known.has(c.column)) out.push({ severity: "WARN", message: `${m.table}.${c.column} exists in the database but not in schema.prisma (harmless, but unexpected)` });

    const idx = live.indexes.filter((i) => i.table === m.table);
    if (m.pk.length && !idx.some((i) => i.primary && sameSet(i.cols, m.pk))) out.push({ severity: "ERROR", message: `${m.table} is missing its primary key on (${m.pk.join(", ")})` });
    for (const u of m.uniques) if (!idx.some((i) => i.unique && sameSet(i.cols, u))) out.push({ severity: "ERROR", message: `${m.table} is missing a UNIQUE constraint on (${u.join(", ")})` });
    for (const ix of m.indexes) if (!idx.some((i) => sameSet(i.cols.slice(0, ix.length), ix) || sameSet(i.cols, ix))) out.push({ severity: "WARN", message: `${m.table} is missing an index on (${ix.join(", ")}) — queries still work, but may be slower` });
    for (const fk of m.fks) if (!live.fks.some((x) => x.table === m.table && sameSet(x.cols, fk.cols) && x.refTable === fk.refTable)) out.push({ severity: "ERROR", message: `${m.table} is missing the foreign key (${fk.cols.join(", ")}) → ${fk.refTable}(${fk.refCols.join(", ")})` });
  }
  return out;
}

export interface Conn { host: string; port: string; user: string; database: string; params: string[]; hints: string[] }

/** Describes a connection string WITHOUT revealing the password. */
export function describeConnection(url: string | undefined): Conn | null {
  if (!url) return null;
  let u: URL;
  try { u = new URL(url); } catch { return { host: "?", port: "?", user: "?", database: "?", params: [], hints: ["DATABASE_URL is not a valid URL. Special characters in the password (@ : / # ?) must be percent-encoded, e.g. @ → %40."] }; }
  const hints: string[] = [];
  const isPooler = /pooler\.supabase\.com$/.test(u.hostname);
  if (isPooler && !u.username.includes(".")) hints.push("Supabase pooler usernames must look like postgres.<project-ref>, not just \"postgres\".");
  if (isPooler && u.port === "6543") hints.push("Port 6543 is Supabase's transaction pooler. It works for the running app, but Prisma CLI commands (migrate) can hang there — use the session pooler on port 5432, or a DIRECT_URL.");
  if (/^db\.[a-z0-9]+\.supabase\.co$/.test(u.hostname)) hints.push("db.<ref>.supabase.co is IPv6-only on many Supabase plans. If your network has no IPv6 this will time out — use the session pooler host (…pooler.supabase.com:5432) instead.");
  if (u.password && /[@#?/]/.test(decodeURIComponent(u.password)) && !/%[0-9A-F]{2}/i.test(u.password)) hints.push("Your password contains special characters that must be percent-encoded in the URL.");
  return { host: u.hostname, port: u.port || "5432", user: u.username, database: u.pathname.replace("/", ""), params: [...u.searchParams.keys()], hints };
}
