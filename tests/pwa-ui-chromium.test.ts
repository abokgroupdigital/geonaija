import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { installEvent, setupDom } from "./_dom";

const ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36";

test("Journeys A + B (Chromium): hidden at first, branded card after delay + interaction, Maybe Later is remembered, Install is only 'installed' once the browser confirms", async () => {
  const w = setupDom({ ua: ANDROID, platform: "Linux armv8l", touchPoints: 5, installPromptApi: true });
  const React = await import("react");
  const { createRoot } = await import("react-dom/client");
  const { act } = React;
  const { default: InstallPrompt } = await import("@/app/components/pwa/InstallPrompt");
  const { default: InstallButton } = await import("@/app/components/pwa/InstallButton");
  mock.timers.enable({ apis: ["setTimeout", "Date"] });

  const root = createRoot(w.document.getElementById("root")!);
  const App = () => React.createElement(React.Fragment, null, React.createElement(InstallPrompt), React.createElement(InstallButton, { className: "footer-install" }));
  const card = () => w.document.querySelector('[role="dialog"]');
  const btn = (re: RegExp) => [...w.document.querySelectorAll("button")].find((b) => re.test(b.textContent ?? "") || re.test(b.getAttribute("aria-label") ?? ""));
  const click = async (el: Element | undefined) => { assert.ok(el, "button exists"); await act(async () => { el.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); }); };
  const tick = async (ms: number) => { await act(async () => { mock.timers.tick(ms); }); };

  await act(async () => { root.render(React.createElement(App)); });
  assert.equal(card(), null, "no card on load");
  assert.equal(w.document.querySelector(".footer-install"), null, "no Install option before the browser says installation is possible");

  // The browser says the app is installable.
  const ev1 = installEvent(w, "dismissed");
  await act(async () => { w.dispatchEvent(ev1); });
  assert.equal(ev1.defaultPrevented, true, "the browser's own mini-prompt is suppressed");
  assert.ok(w.document.querySelector(".footer-install"), "footer 'Install GeoNaija' option appears");
  assert.equal(card(), null, "still no popup immediately");

  await tick(25_000);
  assert.equal(card(), null, "delay alone is not enough: the visitor has not interacted yet");
  await act(async () => { w.dispatchEvent(new w.Event("pointerdown")); });
  const c = card()!; assert.ok(c, "card appears after delay + first interaction");
  assert.equal(c.getAttribute("aria-modal"), "false", "non-blocking");
  assert.match(c.textContent!, /Take GeoNaija Everywhere/); assert.match(c.textContent!, /use GeoNaija SI directly from your home screen/);
  assert.ok(btn(/Install GeoNaija/) && btn(/Maybe Later/));

  // Maybe Later → remembered, not shown again in the cooldown, even on a new page view.
  await click(btn(/Maybe Later/));
  assert.equal(card(), null);
  const saved = JSON.parse(w.localStorage.getItem("geonaija:pwa:dismissed")!); assert.equal(saved.kind, "later");
  await act(async () => { root.unmount(); });
  const root2 = createRoot(w.document.getElementById("root")!);
  await act(async () => { root2.render(React.createElement(App)); });
  await tick(30_000); await act(async () => { w.dispatchEvent(new w.Event("pointerdown")); });
  assert.equal(card(), null, "cooldown: no popup after Maybe Later");

  // …but the visitor can still ask for it from the footer.
  await click(w.document.querySelector(".footer-install") ?? undefined);
  assert.ok(card(), "footer button opens the card on demand");
  await act(async () => { w.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape" })); });
  assert.equal(card(), null, "Escape closes it");

  // Install → native dialog → accepted. Nothing claims success until `appinstalled`.
  const ev2 = installEvent(w, "accepted");
  await act(async () => { w.dispatchEvent(ev2); });
  await click(w.document.querySelector(".footer-install") ?? undefined);
  await click(btn(/^Install GeoNaija$/));
  assert.equal(ev2.calls, 1, "native prompt was shown");
  assert.equal(w.localStorage.getItem("geonaija:pwa:installed"), null, "accepted ≠ installed: not recorded until the browser confirms");
  await tick(3000);
  await act(async () => { w.dispatchEvent(new w.Event("appinstalled")); });
  assert.equal(w.localStorage.getItem("geonaija:pwa:installed"), "1", "appinstalled confirms it");
  assert.equal(w.document.querySelector(".footer-install"), null, "no Install option once installed");
  assert.equal(card(), null);
  await act(async () => { root2.unmount(); });
  mock.timers.reset();
});
