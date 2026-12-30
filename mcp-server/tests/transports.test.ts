import test from "node:test";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import { once } from "node:events";
import { fileURLToPath } from "node:url";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { CourtsideClient } from "../src/courtside.js";
import { createHttpApp } from "../src/http-app.js";

const game = { id: "123", date: "2026-12-30", startTime: "2026-12-31T00:00:00Z", status: "live",
  home: { id: "2", city: "Boston", name: "Celtics" }, away: { id: "4", city: "Chicago", name: "Bulls" },
  markets: [{ title: "Book", markets: [{ key: "h2h", outcomes: [] }] }] };
const envelope = (data: unknown) => ({ data, updatedAt: "2026-12-30T12:00:00Z", stale: false });

async function fixture() {
  const server = createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const resource = url.searchParams.get("resource");
    if (url.searchParams.get("id") === "999") { res.writeHead(503).end(); return; }
    const data = resource === "player-search" ? [{ id: "9", name: "Player", team: "Boston" }]
      : resource === "scoreboard" ? [game, { ...game, id: "124", status: "upcoming" }]
      : resource === "game" ? { game, box: [], shots: [] }
      : resource === "standings" ? [{ name: "Eastern Conference", entries: [] }]
      : resource === "player-profile" ? { id: "9", name: "Player" }
      : resource === "player-log" ? [{ id: "123", date: "2026-12-30", seasonType: "2026-27 Regular Season",
        points: 20, rebounds: 5, assists: 4, fg: [8, 12], three: [2, 4], ft: [2, 2] }]
      : resource === "teams" ? [game.home, game.away] : resource === "team-stats" ? [{ name: "avgPoints", value: "110" }]
      : resource === "odds-api" ? { configured: false, events: [] } : null;
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(envelope(data)));
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return { server, url: `http://127.0.0.1:${(server.address() as { port: number }).port}` };
}

async function stop(server: Server) {
  await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
}

async function exercise(client: Client) {
  const tools = await client.listTools();
  assert.deepEqual(tools.tools.map((tool) => tool.name).sort(), [
    "get_live_scores", "get_game_details", "get_standings", "get_player_stats", "get_team_stats", "get_game_schedule", "get_odds", "search_players",
  ].sort());
  const search = await client.callTool({ name: "search_players", arguments: { query: "Player" } });
  assert.equal((search.structuredContent as { data: { id: string }[] }).data[0].id, "9");
  const live = await client.callTool({ name: "get_live_scores", arguments: {} });
  assert.equal((live.structuredContent as { data: unknown[] }).data.length, 1);
  const player = await client.callTool({ name: "get_player_stats", arguments: { player_id: "9", limit: 1 } });
  assert.equal((player.structuredContent as { summary: { points: number } }).summary.points, 20);
  const odds = await client.callTool({ name: "get_odds", arguments: { game_id: "123", market: "h2h" } });
  assert.equal((odds.structuredContent as { books: unknown[] }).books.length, 1);
  const failed = await client.callTool({ name: "get_game_details", arguments: { game_id: "999" } });
  assert.equal(failed.isError, true);
  const invalid = await client.callTool({ name: "get_game_details", arguments: { game_id: "../bad" } });
  assert.equal(invalid.isError, true);
  assert.equal((await client.listResources()).resources.length, 2);
  assert.equal((await client.listResourceTemplates()).resourceTemplates.length, 1);
  assert.equal((await client.readResource({ uri: "courtside://nba/games/123" })).contents.length, 1);
  assert.equal((await client.listPrompts()).prompts.length, 2);
  assert.equal((await client.getPrompt({ name: "game_preview", arguments: { game_id: "123" } })).messages.length, 1);
}

test("stdio transport serves tools, resources and prompts", async () => {
  const backend = await fixture();
  const client = new Client({ name: "test-client", version: "1.0.0" });
  try {
    await client.connect(new StdioClientTransport({
      command: process.execPath, args: [fileURLToPath(new URL("../dist/stdio.js", import.meta.url))],
      env: { ...process.env, COURTSIDE_API_URL: backend.url },
    }));
    await exercise(client);
  } finally { await client.close(); await stop(backend.server); }
});

test("streamable HTTP transport serves independent requests", async () => {
  const backend = await fixture();
  const { app, close } = createHttpApp("127.0.0.1", new CourtsideClient(backend.url));
  const listener = app.listen(0, "127.0.0.1");
  await once(listener, "listening");
  const port = (listener.address() as { port: number }).port;
  const client = new Client({ name: "test-client", version: "1.0.0" });
  try {
    await client.connect(new StreamableHTTPClientTransport(new URL(`http://127.0.0.1:${port}/mcp`)));
    await exercise(client);
  } finally {
    await client.close();
    await close();
    await new Promise<void>((resolve) => listener.close(() => resolve()));
    await stop(backend.server);
  }
});
