import { describeConnection } from "@/lib/db-doctor";

/**
 * Warnings for `npm run dev` only (NODE_ENV=development), about production values that were copied into a local .env.
 * Each one is a real way a local server misbehaves or touches live data, and none of them is visible in the browser until it bites.
 * Never prints a key or a password: only the key's kind (live/test) and the database's host name.
 */
export function devEnvWarnings(env: NodeJS.ProcessEnv = process.env): string[] {
  if (env.NODE_ENV !== "development") return [];
  const out: string[] = [];

  const pk = (env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ?? "").trim();
  const sk = (env.CLERK_SECRET_KEY ?? "").trim();
  if (pk.startsWith("pk_live_") || sk.startsWith("sk_live_")) {
    out.push("Clerk PRODUCTION keys (pk_live_ / sk_live_) are set, but Clerk only allows them on your real domain, so sign-in fails here with \"Production Keys are only allowed for domain geonaija.com\". For local work use your Clerk *Development* keys (pk_test_ / sk_test_) in .env.local, or leave both Clerk keys empty to run without sign-in. Keep the live keys only in Vercel (Production).");
  }

  const adminHost = (env.ADMIN_HOST ?? "").trim();
  if (adminHost && !/^(admin\.)?localhost(:\d+)?$/i.test(adminHost)) {
    out.push(`ADMIN_HOST is "${adminHost}", so /admin on this machine redirects to that address instead of opening locally. Leave ADMIN_HOST empty in local development (or use admin.localhost:3000).`);
  }

  const conn = describeConnection(env.DATABASE_URL);
  if (conn && conn.host !== "?" && !/^(localhost|127\.0\.0\.1|::1|\[::1\]|host\.docker\.internal)$/i.test(conn.host)) {
    out.push(`This dev server is connected to a REMOTE database (${conn.host}). Admin saves, imports and SI conversations made here change that data for real. If it is your production database, use a separate development database for day-to-day work.`);
  }
  return out;
}
