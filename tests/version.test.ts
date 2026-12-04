import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { APP_VERSION } from "@/lib/version";

test("version: 2.1.5 everywhere it is declared", () => {
  assert.equal(APP_VERSION, "2.1.5");
  const pkg = JSON.parse(readFileSync("package.json", "utf8"));
  const lock = JSON.parse(readFileSync("package-lock.json", "utf8"));
  assert.equal(pkg.version, "2.1.5");
  assert.equal(lock.version, "2.1.5");
  assert.equal(lock.packages[""].version, "2.1.5");
});
