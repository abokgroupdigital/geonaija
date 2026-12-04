import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { installEvent, setupDom } from "./_dom";

// One scenario per file: the install store is a module-level singleton, so each file gets a fresh browser.
test("Journey C: iOS home-screen app (navigator.standalone) never sees the invitation or an Install button", async () => {
  const w = setupDom({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) Mobile/15E148 Safari/604.1", platform: "iPhone", touchPoints: 5, installPromptApi: false, navigatorStandalone: true });
  const React = await import("react"); const { createRoot } = await import("react-dom/client"); const { act } = React;
  const { default: InstallPrompt } = await import("@/app/components/pwa/InstallPrompt");
  const { default: InstallButton } = await import("@/app/components/pwa/InstallButton");
  mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const root = createRoot(w.document.getElementById("root")!);
  await act(async () => { root.render(React.createElement(React.Fragment, null, React.createElement(InstallPrompt), React.createElement(InstallButton, { className: "footer-install" }))); });
  await act(async () => { w.dispatchEvent(installEvent(w, "dismissed")); });
  await act(async () => { mock.timers.tick(60_000); }); await act(async () => { w.dispatchEvent(new w.Event("pointerdown")); });
  assert.equal(w.document.querySelector('[role="dialog"]'), null);
  assert.equal(w.document.querySelector(".footer-install"), null);
  assert.equal(w.localStorage.getItem("geonaija:pwa:installed"), "1", "running as an installed app is remembered");
  await act(async () => { root.unmount(); }); mock.timers.reset();
});
