import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanBookmarkPath, cleanBookmarkTitle, titleFromPath } from "../lib/bookmarks";

test("bookmark paths: only safe on-site public pages are accepted", () => {
  assert.equal(cleanBookmarkPath("/states/kano"), "/states/kano");
  assert.equal(cleanBookmarkPath("/states/akwa%20ibom?x=1#top"), "/states/akwa%20ibom");
  assert.equal(cleanBookmarkPath("/states/kano/"), "/states/kano");
  assert.equal(cleanBookmarkPath("/"), "/");
  for (const bad of ["//evil.com", "https://evil.com", "states/kano", "/admin", "/admin/x", "/api/bookmarks", "/sign-in", "/bookmarks", "/profile", "/a/../b", "/a b", "/a<script>", "", 5, null, undefined, "/" + "a".repeat(200)]) {
    assert.equal(cleanBookmarkPath(bad), null, String(bad));
  }
});

test("bookmark titles are plain, short text with a fallback", () => {
  assert.equal(cleanBookmarkTitle("  Kano   State ", "x"), "Kano State");
  assert.equal(cleanBookmarkTitle("<b>Hi</b>", "x"), "b Hi /b");
  assert.equal(cleanBookmarkTitle("", "Fallback"), "Fallback");
  assert.equal(cleanBookmarkTitle(42, "Fallback"), "Fallback");
  assert.equal(cleanBookmarkTitle("a".repeat(500), "x").length, 120);
});

test("title from path", () => {
  assert.equal(titleFromPath("/states/akwa-ibom"), "Akwa Ibom");
  assert.equal(titleFromPath("/states/akwa%20ibom"), "Akwa Ibom");
  assert.equal(titleFromPath("/"), "Home");
});
