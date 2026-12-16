import { test } from "node:test";
import assert from "node:assert/strict";
import { adminUrl, hostOnly, isAdminHost, routeByHost } from "../lib/admin-host";

const base = { search: "", protocol: "https:", adminHost: "admin.geonaija.com", siteUrl: "https://geonaija.com" };
const go = (host: string, pathname: string, search = "") => routeByHost({ ...base, host, pathname, search });

test("hostOnly / isAdminHost ignore case and port", () => {
  assert.equal(hostOnly(" Admin.GeoNaija.com:443 "), "admin.geonaija.com");
  assert.equal(isAdminHost("ADMIN.geonaija.com", "admin.geonaija.com"), true);
  assert.equal(isAdminHost("geonaija.com", "admin.geonaija.com"), false);
  assert.equal(isAdminHost("admin.geonaija.com", ""), false);
  assert.equal(isAdminHost(null, "admin.geonaija.com"), false);
  assert.equal(isAdminHost("evil-admin.geonaija.com", "admin.geonaija.com"), false);
});

test("off when ADMIN_HOST is empty: nothing is redirected", () => {
  assert.deepEqual(routeByHost({ ...base, adminHost: "", host: "localhost:3000", pathname: "/admin/news" }), { kind: "next" });
});

test("public address: /admin moves to the admin address, everything else untouched", () => {
  assert.deepEqual(go("geonaija.com", "/admin/news", "?edit=1"), { kind: "redirect", url: "https://admin.geonaija.com/admin/news?edit=1" });
  assert.deepEqual(go("www.geonaija.com", "/admin"), { kind: "redirect", url: "https://admin.geonaija.com/admin" });
  assert.deepEqual(go("geonaija.com", "/administrators"), { kind: "next" }); // not under /admin
  for (const p of ["/", "/states", "/news", "/sign-in", "/sign-up", "/api/si/chat"]) assert.deepEqual(go("geonaija.com", p), { kind: "next" });
});

test("admin address: only admin, sign-in, cron and icons; the rest goes to the public site", () => {
  assert.deepEqual(go("admin.geonaija.com", "/"), { kind: "redirect", url: "https://admin.geonaija.com/admin" });
  for (const p of ["/admin", "/admin/users", "/api/admin/si-homepage", "/api/admin/upload", "/sign-in", "/sign-in/sso-callback", "/api/cron/update", "/icon", "/robots.txt"]) assert.deepEqual(go("admin.geonaija.com", p), { kind: "next" }, p);
  assert.deepEqual(go("admin.geonaija.com", "/states/Kano", "?x=1"), { kind: "redirect", url: "https://geonaija.com/states/Kano?x=1" });
  assert.deepEqual(go("admin.geonaija.com", "/sign-up"), { kind: "redirect", url: "https://geonaija.com/sign-up" });
  assert.deepEqual(go("admin.geonaija.com", "/api/si/chat"), { kind: "redirect", url: "https://geonaija.com/api/si/chat" });
});

test("local testing with a port keeps the port in redirects", () => {
  const r = routeByHost({ ...base, adminHost: "admin.localhost:3000", protocol: "http:", host: "localhost:3000", pathname: "/admin/x" });
  assert.deepEqual(r, { kind: "redirect", url: "http://admin.localhost:3000/admin/x" });
});

test("adminUrl: absolute on the admin host, plain path when off", () => {
  assert.equal(adminUrl("/sign-in", "admin.geonaija.com"), "https://admin.geonaija.com/sign-in");
  assert.equal(adminUrl("/x", "admin.localhost:3000"), "http://admin.localhost:3000/x");
  assert.equal(adminUrl("/sign-in", ""), "/sign-in");
});
