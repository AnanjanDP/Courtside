import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";
import * as z from "zod/v4";
import { CourtsideClient, CourtsideError, easternToday, matchOdds, summarizeLog, type Game, type LogGame } from "./courtside.js";

const id = z.string().regex(/^\d{1,12}$/).describe("ESPN numeric identifier as a string");
const date = z.iso.date().describe("Eastern Time game date in YYYY-MM-DD format");
const market = z.enum(["h2h", "spreads", "totals"]);
const json = (value: unknown) => JSON.stringify(value);

async function toolResult(work: () => Promise<unknown>) {
  try {
    const result = await work();
    return { content: [{ type: "text" as const, text: json(result) }], structuredContent: result as Record<string, unknown> };
  } catch (error) {
    return { isError: true, content: [{ type: "text" as const, text: error instanceof CourtsideError ? error.message : "The requested data is unavailable." }] };
  }
}

export function createCourtsideServer(client = new CourtsideClient()) {
  const server = new McpServer({ name: "courtside-nba", version: "1.0.0" });
  const annotations = { readOnlyHint: true, destructiveHint: false };
  server.registerTool("search_players", {
    description: "Find NBA players by name and return their ESPN IDs. Use this before requesting player statistics.",
    inputSchema: z.object({ query: z.string().trim().min(2).max(80) }), annotations,
  }, ({ query }) => toolResult(() => client.nba("player-search", { query })));
  server.registerTool("get_live_scores", {
    description: "Get NBA games currently live on the Eastern Time date. Includes scores, status and feed freshness.",
    inputSchema: z.object({}), annotations,
  }, () => toolResult(async () => {
    const feed = await client.nba<Game[]>("scoreboard", { date: easternToday() });
    return { ...feed, data: feed.data.filter((game) => game.status === "live") };
  }));
  server.registerTool("get_game_schedule", {
    description: "Get NBA games for an Eastern Time date, optionally filtered by status.",
    inputSchema: z.object({ date: date.optional(), status: z.enum(["all", "upcoming", "live", "final"]).default("all") }), annotations,
  }, ({ date: day, status }) => toolResult(async () => {
    const feed = await client.nba<Game[]>("scoreboard", { date: day ?? easternToday() });
    return { ...feed, data: status === "all" ? feed.data : feed.data.filter((game) => game.status === status) };
  }));
  server.registerTool("get_game_details", {
    description: "Get a game scoreboard, period scores and player box scores. Shot locations are optional.",
    inputSchema: z.object({ game_id: id, include_shots: z.boolean().default(false) }), annotations,
  }, ({ game_id, include_shots }) => toolResult(async () => {
    const feed = await client.nba<{ game: Game; box: unknown[]; shots: unknown[] }>("game", { id: game_id });
    return { ...feed, data: { game: feed.data.game, box: feed.data.box, ...(include_shots ? { shots: feed.data.shots } : {}) } };
  }));
  server.registerTool("get_standings", {
    description: "Get current NBA conference standings.",
    inputSchema: z.object({ conference: z.enum(["all", "east", "west"]).default("all") }), annotations,
  }, ({ conference }) => toolResult(async () => {
    const feed = await client.nba<{ name: string }[]>("standings");
    return { ...feed, data: conference === "all" ? feed.data : feed.data.filter((item) => item.name.toLowerCase().startsWith(conference)) };
  }));
  server.registerTool("get_player_stats", {
    description: "Get a player profile, regular-season averages and recent game logs. Season is the ending year.",
    inputSchema: z.object({ player_id: id, season: z.number().int().min(2000).max(2100).optional(), limit: z.number().int().min(1).max(50).default(10) }), annotations,
  }, ({ player_id, season, limit }) => toolResult(async () => {
    const [profile, log] = await Promise.all([
      client.nba<unknown>("player-profile", { player: player_id }),
      client.nba<LogGame[]>("player-log", { player: player_id, ...(season ? { season: String(season) } : {}) }),
    ]);
    const games = log.data.filter((game) => game.seasonType.includes("Regular Season")).slice(0, limit);
    return { profile, season: season ?? "current", summary: summarizeLog(games),
      gameLog: { ...log, data: games } };
  }));
  server.registerTool("get_team_stats", {
    description: "Get current season NBA team statistics by ESPN team ID. Use get_standings to discover IDs.",
    inputSchema: z.object({ team_id: id }), annotations,
  }, ({ team_id }) => toolResult(async () => {
    const [teams, stats] = await Promise.all([client.nba<{ id: string }[]>("teams"), client.nba<unknown[]>("team-stats", { team: team_id })]);
    return { team: teams.data.find((team) => team.id === team_id) ?? null, stats };
  }));
  server.registerTool("get_odds", {
    description: "Get available moneyline, spread and total prices for an NBA game. The optional odds_api source requires a configured Courtside key and may consume credits.",
    inputSchema: z.object({ game_id: id, source: z.enum(["espn", "odds_api"]).default("espn"), market: market.optional() }), annotations,
  }, ({ game_id, source, market: selected }) => toolResult(async () => {
    const game = await client.nba<{ game: Game }>("game", { id: game_id });
    if (source === "espn") {
      const books = game.data.game.markets as { markets: { key: string }[] }[];
      return { source, game_id, updatedAt: game.updatedAt, stale: game.stale,
        books: books.map((book) => ({ ...book, markets: selected ? book.markets.filter((item) => item.key === selected) : book.markets })) };
    }
    const board = await client.oddsApi();
    if (!board.data.configured) throw new CourtsideError("The Odds API is not configured on Courtside.");
    const event = matchOdds(game.data.game, board.data.events);
    return { source, game_id, updatedAt: board.updatedAt, stale: board.stale,
      books: event?.books.map((book) => ({ ...book, markets: selected ? book.markets.filter((item) => item.key === selected) : book.markets })) ?? [] };
  }));

  const resource = (uri: URL, data: unknown) => ({ contents: [{ uri: uri.href, mimeType: "application/json", text: json(data) }] });
  server.registerResource("nba-standings", "courtside://nba/standings", {
    title: "NBA standings", mimeType: "application/json", description: "Current conference standings",
  }, async (uri) => resource(uri, await client.nba("standings")));
  server.registerResource("nba-today", "courtside://nba/scores/today", {
    title: "Today's NBA scoreboard", mimeType: "application/json", description: "All games on today's Eastern Time slate",
  }, async (uri) => resource(uri, await client.nba("scoreboard", { date: easternToday() })));
  server.registerResource("nba-game", new ResourceTemplate("courtside://nba/games/{id}", { list: undefined }), {
    title: "NBA game details", mimeType: "application/json", description: "Game and box score by ESPN game ID",
  }, async (uri, variables) => {
    const gameId = id.parse(variables.id);
    const feed = await client.nba<{ game: Game; box: unknown[] }>("game", { id: gameId });
    return resource(uri, { ...feed, data: { game: feed.data.game, box: feed.data.box } });
  });
  server.registerPrompt("game_preview", {
    description: "Prepare a data-grounded NBA game preview.",
    argsSchema: z.object({ game_id: id }),
  }, ({ game_id }) => ({ messages: [{ role: "user", content: { type: "text",
    text: `Use get_game_details for game ${game_id}, then get_team_stats for both teams. Summarize the matchup, cite data freshness, and state when information is missing.` } }] }));
  server.registerPrompt("team_comparison", {
    description: "Compare two NBA teams using Courtside statistics.",
    argsSchema: z.object({ first_team_id: id, second_team_id: id }),
  }, ({ first_team_id, second_team_id }) => ({ messages: [{ role: "user", content: { type: "text",
    text: `Use get_team_stats for teams ${first_team_id} and ${second_team_id}. Compare scoring, rebounds, assists and shooting percentages, noting data freshness.` } }] }));
  return server;
}
