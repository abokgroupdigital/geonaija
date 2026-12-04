export type DbIssue = "NONE" | "MISSING_TABLES" | "UNREACHABLE" | "NO_URL" | "OTHER";

/** Classifies a Prisma/driver error into something a human can act on. */
export function classifyDbError(e: unknown): DbIssue {
  const msg = e instanceof Error ? `${e.name} ${e.message}` : String(e);
  const code = (e as { code?: string } | null)?.code;
  if (/DATABASE_URL is not set/i.test(msg)) return "NO_URL";
  if (code === "P2021" || code === "P2010" || /does not exist in the current database|relation .* does not exist|P2021/i.test(msg)) return "MISSING_TABLES";
  if (/DatabaseNotReachable|ECONNREFUSED|ENOTFOUND|ETIMEDOUT|P1001|P1000|P1002|password authentication failed|Can't reach database/i.test(msg)) return "UNREACHABLE";
  return "OTHER";
}

export const DB_ADVICE: Record<Exclude<DbIssue, "NONE">, string> = {
  NO_URL: "DATABASE_URL is not set. Create a .env file in the project root (copy .env.example) with your PostgreSQL connection string, then restart.",
  MISSING_TABLES: "The database is reachable but has no GeoNaija tables yet. Run `npm run db:setup` (applies the migrations, then loads the data). If the Prisma CLI hangs for you, apply the SQL files in prisma/migrations through the Supabase SQL Editor instead, then run `npm run db:seed`.",
  UNREACHABLE: "The database could not be reached. Check DATABASE_URL in your .env, that the database is running, and your internet connection if it is hosted (e.g. Supabase), then restart.",
  OTHER: "The database returned an unexpected error. See the server terminal for details.",
};
