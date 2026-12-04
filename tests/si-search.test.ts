import test from "node:test";
import assert from "node:assert/strict";
import { pickProvider, searchEnabled, searchExternal, type Fetcher } from "@/lib/si/search";
import { externalQueries } from "@/lib/rag/retrieval";
import { AGENTS } from "@/lib/si/agents/definitions";

const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "content-type": "application/json" } });
const wikiPage = (title: string, extract: string) => ({ query: { pages: { "1": { title, extract, index: 1 } } } });

test("search: provider choice follows the keys that exist; no key means Wikipedia", () => {
  assert.equal(pickProvider({}), "wikipedia");
  assert.equal(pickProvider({ TAVILY_API_KEY: "t" }), "tavily");
  assert.equal(pickProvider({ BRAVE_SEARCH_API_KEY: "b", SERPER_API_KEY: "s" }), "brave");
  assert.equal(pickProvider({ SEARCH_PROVIDER: "serper", SERPER_API_KEY: "s", TAVILY_API_KEY: "t" }), "serper");
  assert.equal(pickProvider({ SEARCH_PROVIDER: "tavily" }), "wikipedia", "forcing a provider without its key falls back");
  assert.equal(searchEnabled({ SI_WEB_SEARCH: "off" }), false);
  assert.equal(searchEnabled({}), true);
});

test("search: keyless mode reads Wikipedia and Wikivoyage and returns linked external items", async () => {
  const seen: string[] = [];
  const f: Fetcher = async (url) => {
    seen.push(url);
    return json(url.includes("wikivoyage") ? wikiPage("Adamawa State", "See: Lamido Palace, Mandara Mountains.") : wikiPage("Adamawa State", "Adamawa is a state in north-eastern Nigeria."));
  };
  const items = await searchExternal(["Adamawa State Nigeria tourist attractions"], { fetcher: f, env: {}, travel: true });
  assert.ok(items.length >= 2);
  assert.ok(items.every((i) => i.kind === "EXTERNAL_SOURCE" && i.url?.startsWith("https://")));
  assert.ok(seen.every((u) => /^https:\/\/en\.wiki(pedia|voyage)\.org\//.test(u)), "only the fixed hosts are ever called");
});

test("search: Tavily results are used, trimmed, and non-https links are dropped", async () => {
  const f: Fetcher = async (url, init) => {
    if (url.includes("tavily")) {
      assert.match(String((init?.headers as Record<string, string>).authorization), /^Bearer key123$/);
      return json({ results: [{ title: "Visit Yola", url: "https://example.com/yola", content: "<b>Yola</b> has the Lamido's Palace." }, { title: "Bad", url: "javascript:alert(1)", content: "x" }] });
    }
    return json({ query: { pages: {} } });
  };
  const items = await searchExternal(["yola"], { fetcher: f, env: { TAVILY_API_KEY: "key123" } });
  const yola = items.find((i) => i.label === "Visit Yola")!;
  assert.equal(yola.text, "Yola has the Lamido's Palace.");
  assert.equal(items.find((i) => i.label === "Bad")?.url, undefined);
});

test("search: failures and timeouts never throw and never block the answer", async () => {
  const boom: Fetcher = async () => { throw new Error("network down"); };
  assert.deepEqual(await searchExternal(["anything at all here"], { fetcher: boom, env: { TAVILY_API_KEY: "k" } }), []);
  const bad: Fetcher = async () => json({}, 500);
  assert.deepEqual(await searchExternal(["anything at all here"], { fetcher: bad, env: {} }), []);
  assert.deepEqual(await searchExternal(["x"], { fetcher: boom, env: { SI_WEB_SEARCH: "off" } }), []);
});

test("search: trips are searched by destination; greetings are not searched", () => {
  const names = ["Adamawa", "Lagos", "FCT"];
  assert.deepEqual(externalQueries({ task: "TRAVEL" }, "Plan a 4-day trip around Adamawa State with a budget of ₦800,000 for 2 people.", names), ["Adamawa State Nigeria tourist attractions", "Adamawa State Nigeria travel guide hotels how to get there"]);
  assert.equal(externalQueries({ task: "GENERAL_QA" }, "hi", names).length, 0);
  assert.equal(externalQueries({ task: "RESEARCH" }, "Explain Nigeria's oil and gas resources", names)[0], "Explain Nigeria's oil and gas resources");
});

test("prompts: agents never tell the model to hide behind the database or leak internal labels", () => {
  for (const a of Object.values(AGENTS)) assert.doesNotMatch(a.system, /Name an attraction only if it appears|keep the plan generic|Answer from \[GEONAIJA DATABASE\] first/);
  assert.match(AGENTS.travel.system, /Name real places/);
  assert.match(AGENTS.travel.system, /flight/i);
  assert.match(AGENTS.knowledge.system, /never say a record is missing/);
  assert.match(AGENTS.travel.system, /NEVER mention the labels/);
});

import { topicTokens } from "@/lib/si/search";
import { classify } from "@/lib/si/classifier";
import { isClarifyingReply } from "@/lib/si/orchestrator";

test("search: a request about the task itself has no topic, so nothing unrelated is looked up", async () => {
  const ask = "Help me write a project proposal. Ask me for my topic and level, then outline the problem statement, objectives, methodology and a timeline.";
  assert.deepEqual(topicTokens(ask), []);
  assert.deepEqual(externalQueries({ task: "PROJECT_DESIGN" }, ask, ["Lagos"]), []);
  assert.ok(topicTokens("The impact of solar power on rural electrification in Kebbi").includes("solar"));
  const f: Fetcher = async () => json(wikiPage("Proposal", "A proposal is an offer."));
  assert.deepEqual(await searchExternal(["solar power"], { fetcher: f, env: {}, topic: ["solar"] }), [], "results that never mention the topic are dropped");
});

test("verification: project planning is not verified, and a clarifying reply is never flagged", () => {
  assert.equal(classify("Help me write a project proposal. Ask me for my topic and level.").verify, false);
  assert.equal(isClarifyingReply("What is your topic?\n\nWhat level are you at?"), true);
  assert.equal(isClarifyingReply("The area of a circle is $A=\\pi r^2$. Use it like this."), false);
  assert.doesNotMatch(AGENTS.project.system, /Work in stages|Step 1 – Clarify/);
});
