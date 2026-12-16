import { test } from "node:test";
import assert from "node:assert/strict";
import { devEnvWarnings } from "../lib/dev-env-check";

const env = (o: Record<string, string>) => o as unknown as NodeJS.ProcessEnv;
const dev = { NODE_ENV: "development" };

test("production Clerk keys on a local dev server: named, with the fix, and the key itself never printed", () => {
  const w = devEnvWarnings(env({ ...dev, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_live_SECRETVALUE123", CLERK_SECRET_KEY: "sk_live_SECRETVALUE456" }));
  assert.equal(w.length, 1);
  assert.match(w[0], /PRODUCTION keys[\s\S]*pk_test_ \/ sk_test_[\s\S]*leave both Clerk keys empty/);
  assert.ok(!w[0].includes("SECRETVALUE"));
  assert.equal(devEnvWarnings(env({ ...dev, CLERK_SECRET_KEY: "sk_live_x" })).length, 1); // either key alone is enough
});

test("development Clerk keys, or no Clerk keys, are fine", () => {
  assert.deepEqual(devEnvWarnings(env({ ...dev })), []);
  assert.deepEqual(devEnvWarnings(env({ ...dev, NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_test_abc", CLERK_SECRET_KEY: "sk_test_abc" })), []);
});

test("a remote database and a live ADMIN_HOST are flagged on a dev server; local ones are not; the password is never printed", () => {
  const w = devEnvWarnings(env({ ...dev, DATABASE_URL: "postgresql://postgres.abc:HUNTER2@aws-0-eu.pooler.supabase.com:5432/postgres", ADMIN_HOST: "admin.geonaija.com" }));
  assert.equal(w.length, 2);
  assert.match(w.join(" "), /REMOTE database \(aws-0-eu\.pooler\.supabase\.com\)/);
  assert.match(w.join(" "), /ADMIN_HOST is "admin\.geonaija\.com"/);
  assert.ok(!w.join(" ").includes("HUNTER2"));
  assert.deepEqual(devEnvWarnings(env({ ...dev, DATABASE_URL: "postgresql://u:p@localhost:5432/db", ADMIN_HOST: "admin.localhost:3000" })), []);
  assert.deepEqual(devEnvWarnings(env({ ...dev, DATABASE_URL: "postgresql://u:p@127.0.0.1:5432/db" })), []);
});

test("nothing is reported outside local development (production and Vercel previews are unaffected)", () => {
  const live = { NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: "pk_live_x", CLERK_SECRET_KEY: "sk_live_x", ADMIN_HOST: "admin.geonaija.com", DATABASE_URL: "postgresql://u:p@db.example.com:5432/db" };
  assert.deepEqual(devEnvWarnings(env({ NODE_ENV: "production", ...live })), []);
  assert.deepEqual(devEnvWarnings(env({ NODE_ENV: "test", ...live })), []);
  assert.deepEqual(devEnvWarnings(env({ ...live })), []);
});
