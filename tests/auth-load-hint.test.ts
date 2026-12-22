import { test } from "node:test";
import assert from "node:assert/strict";
import { authLoadHint } from "../lib/auth-load-hint";

test("production Clerk keys on localhost (the 'Production Keys are only allowed for domain' case) get the exact fix", () => {
  for (const hostname of ["localhost", "127.0.0.1", "admin.localhost", "LOCALHOST"]) {
    const h = authLoadHint({ hostname, publishableKey: "pk_live_abcdef" });
    assert.equal(h.cause, "local-live-keys", hostname);
    assert.match(h.owner.join(" "), /pk_test_/);
    assert.match(h.owner.join(" "), /leave both empty/);
    assert.match(h.owner.join(" "), /Vercel/);
  }
});

test("anywhere else, or with test keys, the visitor gets a generic message and the owner gets the checklist", () => {
  for (const [hostname, key] of [["geonaija.com", "pk_live_x"], ["admin.geonaija.com", "pk_live_x"], ["localhost", "pk_test_x"], ["localhost", undefined]] as const) {
    const h = authLoadHint({ hostname, publishableKey: key });
    assert.equal(h.cause, "unreachable", `${hostname} ${key}`);
    assert.match(h.visitor, /internet connection[\s\S]*blocker[\s\S]*reload/i);
    assert.ok(h.owner.some((o) => /DNS record/.test(o)) && h.owner.some((o) => /redeploy/.test(o)));
  }
});

test("the hint never contains a key value", () => {
  const h = authLoadHint({ hostname: "localhost", publishableKey: "pk_live_SECRETVALUE" });
  assert.ok(!JSON.stringify(h).includes("SECRETVALUE"));
});

test("the wording follows the page: sign-up says sign-up, and the default is sign-in", () => {
  assert.equal(authLoadHint({ hostname: "localhost", publishableKey: "pk_live_x", what: "sign-up" }).title, "Sign-up can’t start on this computer");
  assert.equal(authLoadHint({ hostname: "geonaija.com", what: "sign-up" }).title, "Sign-up didn’t load");
  assert.match(authLoadHint({ hostname: "geonaija.com", what: "sign-up" }).visitor, /^The sign-up form could not be loaded/);
  assert.equal(authLoadHint({ hostname: "geonaija.com" }).title, "Sign-in didn’t load");
});
