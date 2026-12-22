import { test } from "node:test";
import assert from "node:assert/strict";
import { chooseMascotRenderer, focusFromField, gazeFromLength, isPasswordField, resolveMascotFocus, webglAvailable } from "../lib/auth-focus";

test("Clerk's real fields map to the right reaction: identifier, email, name and code are 'email'; passwords are 'password'", () => {
  assert.equal(focusFromField({ name: "identifier", type: "text", id: "identifier-field" }), "email");
  assert.equal(focusFromField({ name: "emailAddress", type: "text" }), "email");
  assert.equal(focusFromField({ name: "firstName", type: "text" }), "email");
  assert.equal(focusFromField({ name: "codeInput-0", type: "text", autocomplete: "one-time-code" }), "email");
  assert.equal(focusFromField({ name: "password", type: "password", id: "password-field" }), "password");
  assert.equal(focusFromField({ name: "confirmPassword", type: "password" }), "password");
  assert.equal(focusFromField({ name: "newPassword", type: "text", autocomplete: "new-password" }), "password");
});

test("'show password' (the input becomes type=text) is still a password field", () => {
  assert.equal(isPasswordField({ name: "password", type: "text", id: "password-field" }), true);
  assert.equal(focusFromField({ name: "password", type: "text", id: "password-field" }), "password");
  assert.equal(isPasswordField({ name: "identifier", type: "text" }), false);
});

test("buttons, checkboxes, links and other elements do not change the mascot", () => {
  assert.equal(focusFromField({ tag: "button", type: "submit" }), null);
  assert.equal(focusFromField({ tag: "a" }), null);
  assert.equal(focusFromField({ name: "remember", type: "checkbox" }), null);
  assert.equal(focusFromField({ type: "hidden", name: "password" }), null);
  assert.equal(focusFromField({ tag: "textarea", name: "bio" }), "email");
});

test("SUCCESS only ever comes from Clerk reporting a signed-in session", () => {
  for (const f of ["idle", "email", "password", "success"] as const) {
    assert.equal(resolveMascotFocus(f, true), "success");
    assert.notEqual(resolveMascotFocus(f, false), "success", `${f} with signed-out must not be success`);
    assert.notEqual(resolveMascotFocus(f, undefined), "success", `${f} with unknown auth must not be success`);
  }
  assert.equal(resolveMascotFocus("email", false), "email");
  assert.equal(resolveMascotFocus("password", undefined), "password");
  assert.equal(resolveMascotFocus("success", false), "idle"); // a stale 'success' can never stick
});

test("gaze follows typing, clamped to 0..1", () => {
  assert.equal(gazeFromLength(0), 0);
  assert.equal(gazeFromLength(-3), 0);
  assert.equal(gazeFromLength(Number.NaN), 0);
  assert.equal(gazeFromLength(14), 0.5);
  assert.equal(gazeFromLength(500), 1);
});

test("renderer choice: 3D normally (including 2 cores / 2 GB, which privacy browsers and mid-range phones report); 2D only for no WebGL, clearly weak devices, or data saving", () => {
  assert.equal(chooseMascotRenderer({ webgl: true, cores: 8, memoryGb: 8 }), "3d");
  assert.equal(chooseMascotRenderer({ webgl: true }), "3d"); // unknown hardware: trust it
  assert.equal(chooseMascotRenderer({ webgl: true, cores: 2, memoryGb: 2 }), "3d");
  assert.equal(chooseMascotRenderer({ webgl: true, cores: 6, memoryGb: 4 }), "3d");
  assert.equal(chooseMascotRenderer({ webgl: false, cores: 8 }), "lite");
  assert.equal(chooseMascotRenderer({ webgl: true, cores: 1 }), "lite");
  assert.equal(chooseMascotRenderer({ webgl: true, cores: 4, memoryGb: 1 }), "lite");
  assert.equal(chooseMascotRenderer({ webgl: true, cores: 4, memoryGb: 0.5 }), "lite");
  assert.equal(chooseMascotRenderer({ webgl: true, cores: 8, saveData: true }), "lite");
});

test("WebGL detection: context available, unavailable, and a throwing browser", () => {
  assert.equal(webglAvailable(() => ({ getContext: (id) => (id === "webgl" ? {} : null) })), true);
  assert.equal(webglAvailable(() => ({ getContext: () => null })), false);
  assert.equal(webglAvailable(() => { throw new Error("no canvas"); }), false);
});
