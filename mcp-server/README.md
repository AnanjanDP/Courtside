# Courtside MCP server

An independently deployable TypeScript Model Context Protocol server for Courtside's read-only NBA API. It uses the official MCP TypeScript SDK and Zod. It connects to a running Courtside web application through `COURTSIDE_API_URL`, which defaults to `http://localhost:3000`.

## Build and test

~~~bash
cd mcp-server
npm ci
npm run build
npm test
~~~

The transport tests use a local fixture and exercise tools, resources, prompts, validation and errors over stdio and Streamable HTTP. With Courtside running, set `COURTSIDE_API_URL` if needed and run `npm run test:live` to call all eight tools against the live API. Set `MCP_HTTP_URL` to an MCP endpoint to run the same smoke test over HTTP.

## Stdio

MCP hosts should launch the built entry point directly.

~~~bash
node dist/stdio.js
~~~

Example MCP host configuration. Replace the path with the absolute path to the built file.

~~~json
{
  "mcpServers": {
    "courtside": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-server/dist/stdio.js"],
      "env": {
        "COURTSIDE_API_URL": "http://localhost:3000"
      }
    }
  }
}
~~~

The host configuration format varies by application. Stdio uses stdout for MCP messages.

## Streamable HTTP

~~~bash
npm run http
~~~

Connect an MCP client to `http://127.0.0.1:3100/mcp`. The process also serves `GET /health`. Set `HOST`, `PORT`, and `COURTSIDE_API_URL` in the process environment to change the listener or upstream API.

## Tools

| Tool | Arguments |
| --- | --- |
| `search_players` | `query` player name |
| `get_live_scores` | None |
| `get_game_schedule` | Optional `date` in YYYY-MM-DD and `status` |
| `get_game_details` | `game_id`, optional `include_shots` |
| `get_standings` | Optional `conference` of all, east or west |
| `get_player_stats` | `player_id`, optional ending-year `season` and `limit` |
| `get_team_stats` | `team_id` |
| `get_odds` | `game_id`, optional `source` and `market` |

IDs are ESPN identifiers returned by Courtside. Player summaries use the requested number of most recent regular-season games. Successful calls return JSON text and structured content. Feed timestamps and stale indicators accompany results. The default odds source is ESPN. The optional `odds_api` source requires configuration on Courtside and can consume provider credits.

Resources include `courtside://nba/standings`, `courtside://nba/scores/today`, and the template `courtside://nba/games/{id}`. Prompts include `game_preview` and `team_comparison`.

## MCP Inspector

With Courtside running and the server built, run the interactive inspector from this directory.

~~~bash
npx @modelcontextprotocol/inspector node dist/stdio.js
~~~

The CLI can list or call tools.

~~~bash
npx @modelcontextprotocol/inspector --cli node dist/stdio.js --method tools/list --format json
npx @modelcontextprotocol/inspector --cli node dist/stdio.js --method tools/call --tool-name get_game_schedule --tool-arg date=2026-12-30 --format json
~~~

Inspector has its own Node version requirements. Inspector 2.21.0 lists Node 22.23.4, 24.22.1 or 26.12.1 and newer compatible releases.

## Remote deployment

The included Dockerfile builds the HTTP server independently of the web app.

~~~bash
docker build -t courtside-mcp .
docker run --rm -p 3100:3100 -e COURTSIDE_API_URL=https://your-courtside-host.example courtside-mcp
~~~

Deploy the image to a container host with the same environment variable pointing to a reachable Courtside deployment. The HTTP endpoint is `/mcp` and the health endpoint is `/health`. A hosted Courtside API and a container hosting account are required for a public deployment. No external hosting is provisioned by this repository.
