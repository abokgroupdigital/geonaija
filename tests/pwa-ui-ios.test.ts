import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { setupDom } from "./_dom";

test("iPhone Safari: no beforeinstallprompt, so the card shows the Share → Add to Home Screen → Add guide", async () => {
  const w = setupDom({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Version/17.4 Mobile/15E148 Safari/604.1", platform: "iPhone", touchPoints: 5, installPromptApi: false });
  const React = await import("react"); const { createRoot } = await import("react-dom/client"); const { act } = React;
  const { default: InstallPrompt } = await import("@/app/components/pwa/InstallPrompt");
  mock.timers.enable({ apis: ["setTimeout", "Date"] });
  const root = createRoot(w.document.getElementById("root")!);
  await act(async () => { root.render(React.createElement(InstallPrompt)); });
  assert.equal(w.document.querySelector('[role="dialog"]'), null);
  await act(async () => { mock.timers.tick(21_000); }); await act(async () => { w.dispatchEvent(new w.Event("scroll")); });
  const card = w.document.querySelector('[role="dialog"]')!; assert.ok(card, "invitation appears on iOS without any browser event");
  assert.equal(card.querySelector("ol"), null, "steps are revealed on request");
  const install = [...card.querySelectorAll("button")].find((b) => /Install GeoNaija/.test(b.textContent ?? ""))!;
  await act(async () => { install.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); });
  const t = w.document.querySelector("ol")!.textContent!;
  assert.match(t, /Share/); assert.match(t, /Add to Home Screen/); assert.match(t, /Add/);
  assert.equal(w.localStorage.getItem("geonaija:pwa:installed"), null, "never claims installation on iOS");
  await act(async () => { root.unmount(); }); mock.timers.reset();
});
