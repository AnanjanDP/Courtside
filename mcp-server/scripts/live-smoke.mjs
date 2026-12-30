import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { fileURLToPath } from "node:url";

const client = new Client({ name: "courtside-smoke", version: "1.0.0" });
const transport = process.env.MCP_HTTP_URL ? new StreamableHTTPClientTransport(new URL(process.env.MCP_HTTP_URL)) : new StdioClientTransport({
  command: process.execPath,
  args: [fileURLToPath(new URL("../dist/stdio.js", import.meta.url))],
  env: { ...process.env, COURTSIDE_API_URL: process.env.COURTSIDE_API_URL ?? "http://localhost:3000" },
});
try {
  await client.connect(transport);
  const call = async (name, args = {}) => {
    const result = await client.callTool({ name, arguments: args });
    if (result.isError) throw new Error(`${name} failed: ${result.content?.[0]?.type === "text" ? result.content[0].text : "unknown error"}`);
    console.log(`${name}: OK`);
    return result.structuredContent;
  };
  await call("get_live_scores");
  await call("search_players", { query: "Luka Doncic" });
  const schedule = await call("get_game_schedule");
  await call("get_standings");
  await call("get_team_stats", { team_id: "13" });
  await call("get_player_stats", { player_id: "1966", limit: 3 });
  const gameId = schedule?.data?.[0]?.id ?? "401910211";
  await call("get_game_details", { game_id: gameId });
  await call("get_odds", { game_id: gameId });
} finally { await client.close(); }
