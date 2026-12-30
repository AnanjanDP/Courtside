import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";

export const allowedTools = new Set([
  "search_players", "get_live_scores", "get_game_details", "get_standings",
  "get_player_stats", "get_team_stats", "get_game_schedule", "get_odds",
]);

export type AssistantTool = { name: string; description?: string; inputSchema: Record<string, unknown> };
export type ToolResult = { text: string; failed: boolean };
export type ToolConnection = {
  tools: AssistantTool[];
  call: (name: string, args: Record<string, unknown>) => Promise<ToolResult>;
  close: () => Promise<void>;
};

export async function connectCourtside(): Promise<ToolConnection> {
  const client = new Client({ name: "courtside-assistant", version: "1.0.0" });
  const url = new URL(process.env.COURTSIDE_MCP_URL ?? "http://localhost:3100/mcp");
  if (!["http:", "https:"].includes(url.protocol)) throw new Error("Invalid MCP URL.");
  try {
    await client.connect(new StreamableHTTPClientTransport(url));
    const listing = await client.listTools();
    const tools = listing.tools.filter((tool) => allowedTools.has(tool.name)).map((tool) => ({
      name: tool.name, description: tool.description, inputSchema: tool.inputSchema as Record<string, unknown>,
    }));
    return {
      tools,
      async call(name, args) {
        if (!allowedTools.has(name)) return { text: "Unknown tool.", failed: true };
        if (name === "get_odds" && args.source === "odds_api") {
          return { text: "Use the ESPN odds source for assistant queries.", failed: true };
        }
        const result = await client.callTool({ name, arguments: args });
        const text = result.structuredContent ? JSON.stringify(result.structuredContent)
          : result.content.filter((item) => item.type === "text").map((item) => item.text).join("\n");
        return { text: text || "No data returned.", failed: result.isError === true };
      },
      close: () => client.close(),
    };
  } catch (error) {
    await client.close().catch(() => {});
    throw error;
  }
}
