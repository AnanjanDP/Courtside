import test from "node:test";
import assert from "node:assert/strict";
import { runAssistant, type Model } from "../src/lib/assistant/agent";
import { chatRequest } from "../src/lib/assistant/contracts";
import type { ToolConnection } from "../src/lib/assistant/mcp";
import { mapPlayerSearch } from "../src/lib/nba/espn-adapter";
import { createModel, LocalModelError } from "../src/lib/assistant/ollama";

test("player lookup maps only NBA players", () => {
  assert.deepEqual(mapPlayerSearch({ items: [
    { id: "42", type: "player", league: "nba", displayName: "Player One", teamRelationships: [{ displayName: "Boston Celtics" }] },
    { id: "43", type: "player", league: "wnba", displayName: "Other" },
  ] }), [{ id: "42", name: "Player One", team: "Boston Celtics" }]);
});

test("chat validates conversation length and final role", () => {
  assert.equal(chatRequest.safeParse({ messages: [{ role: "user", content: "Compare players" }] }).success, true);
  assert.equal(chatRequest.safeParse({ messages: [{ role: "assistant", content: "Hello" }] }).success, false);
  assert.equal(chatRequest.safeParse({ messages: [{ role: "user", content: "x".repeat(6001) }] }).success, false);
});

test("assistant relays tool results and links the retrieved player data", async () => {
  const calls: string[] = [];
  const connection: ToolConnection = {
    tools: [{ name: "search_players", inputSchema: {} }, { name: "get_player_stats", inputSchema: {} }],
    async call(name) { calls.push(name); return { text: '{"points":28}', failed: false }; },
    async close() {},
  };
  let step = 0;
  const model: Model = async (outputs) => {
    if (step++ === 0) return { text: "", calls: [{ id: "a", name: "search_players", arguments: '{"query":"Luka Doncic"}' }] };
    if (step === 2) {
      assert.equal(outputs?.[0].call_id, "a");
      return { text: "", calls: [{ id: "b", name: "get_player_stats", arguments: '{"player_id":"3945274","limit":5}' }] };
    }
    assert.equal(outputs?.[0].output, '{"points":28}');
    return { text: "He averaged 28 points.", calls: [] };
  };
  const result = await runAssistant(connection, model);
  assert.deepEqual(calls, ["search_players", "get_player_stats"]);
  assert.equal(result.sources[0].href, "/players/3945274");
  assert.equal(result.answer, "He averaged 28 points.");
});

test("failed or unrecognised tools do not produce unsupported answers", async () => {
  const connection: ToolConnection = {
    tools: [{ name: "get_live_scores", inputSchema: {} }],
    async call() { return { text: "Unavailable", failed: true }; },
    async close() {},
  };
  let step = 0;
  const result = await runAssistant(connection, async () => step++ === 0
    ? { text: "", calls: [{ id: "a", name: "get_live_scores", arguments: "{}" }] }
    : { text: "Invented score", calls: [] });
  assert.deepEqual(result.sources, []);
  assert.doesNotMatch(result.answer, /Invented score/);
});

test("Ollama adapter sends tool results into the next chat turn", async () => {
  const requests: Record<string, unknown>[] = [];
  const mockFetch: typeof fetch = async (_url, init) => {
    requests.push(JSON.parse(String(init?.body)) as Record<string, unknown>);
    const message = requests.length === 1
      ? { role: "assistant", content: "", tool_calls: [{ function: { name: "get_live_scores", arguments: {} } }] }
      : { role: "assistant", content: "No games are live." };
    return Response.json({ message, done: true });
  };
  const model = createModel([{ role: "user", content: "Any live games?" }], [
    { name: "get_live_scores", inputSchema: { type: "object", properties: {} } },
  ], mockFetch);
  const first = await model();
  assert.equal(first.calls[0].name, "get_live_scores");
  const second = await model([{ call_id: first.calls[0].id, output: '{"data":[]}' }]);
  assert.equal(second.text, "No games are live.");
  assert.equal(requests[0].stream, false);
  assert.ok(JSON.stringify(requests[1].messages).includes('"tool_name":"get_live_scores"'));
});

test("Ollama failures are reported without a key", async () => {
  const model = createModel([{ role: "user", content: "Live games?" }], [], async () => new Response("", { status: 503 }));
  await assert.rejects(() => model(), LocalModelError);
});
