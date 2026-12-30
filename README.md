# Courtside

**NBA scores, statistics and odds analysis in one workspace.**

Courtside brings game schedules, box scores, player and team analytics, and market prices together in a responsive Next.js application. A standalone Model Context Protocol (MCP) server makes the same data available to compatible AI clients.

**Live site** — [Open Courtside on Vercel](https://courtside-2k26.vercel.app)

## Explore

| Area | What you can do |
| --- | --- |
| Game center | Browse the daily slate and live scores |
| Scores | Filter games by date and status, then open a game for its box score and shot chart |
| Standings | View Eastern and Western Conference standings |
| Statistics | Explore team and player profiles, shooting percentages and game logs |
| Analytics | Compare team performance and recent player trends |
| Odds | Compare available NBA moneylines, spreads and totals, including implied probabilities and bookmaker margin |
| Odds calculator | Convert odds formats and calculate payouts, parlays and expected value with manual inputs |
| Developers | Explore the MCP tool catalog and setup instructions |

The odds page opens NBA market analysis first. The standalone calculator is available from there at `/odds/calculator`.

## Quick start

Use Node.js 22.12 or newer and npm.

~~~bash
npm ci
npm run dev
~~~

Open [http://localhost:3000](http://localhost:3000). The public ESPN feed works without an API key. The web app can run without PostgreSQL or Redis for a basic local preview.

### Local infrastructure

For shared caching, persistent snapshots and scheduled updates, install Docker Compose and create a local `.env.local` with the following values.

~~~dotenv
DATABASE_URL=postgresql://courtside:courtside@localhost:15432/courtside
REDIS_URL=redis://localhost:16379
~~~

Then run the included services.

~~~bash
npm run infra:up
npm run db:deploy
npm run dev
~~~

Run the worker in another terminal:

~~~bash
npm run worker
~~~

The example environment uses PostgreSQL on port 15432 and Redis on port 16379. To run the web app, worker, database, cache and MCP server together in containers:

~~~bash
docker compose --profile app up -d --build
~~~

The web app is available at [http://localhost:3000](http://localhost:3000). The Compose MCP service is reachable within the Compose network. Stop the stack with `docker compose down`. Named volumes are retained.

## Configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection for Prisma, snapshots and job history |
| `REDIS_URL` | Shared cache, request counters and BullMQ queue |
| `ODDS_API_KEY` | Optional The Odds API key for multi-bookmaker comparisons |
| `COURTSIDE_API_URL` | Base URL of the running web app for the standalone MCP server |

The default ESPN integration needs no key. The optional multi-bookmaker provider requires an account and may consume credits. See [odds provider notes](docs/odds-providers.md) for setup and limitations.

## MCP server

The server exposes eight read-only NBA tools over stdio and Streamable HTTP, along with resources and prompts. With the web app running, build and start the HTTP server in another terminal:

~~~bash
npm --prefix mcp-server ci
npm --prefix mcp-server run build
npm --prefix mcp-server run http
~~~

The default endpoint is `http://127.0.0.1:3100/mcp`. See the [MCP server guide](mcp-server/README.md) for client configuration, Inspector examples and deployment instructions.

### Connect Courtside to ChatGPT

On ChatGPT web, custom MCP connections are available in eligible Business and Enterprise/Edu workspaces with permission to create plugins.

1. Open **Plugins**, select **+**, then **Add custom MCP server**.
2. Enter `Courtside` as the name and use `https://courtside-mcp.onrender.com/mcp` as the connection URL.
3. Review the displayed notice, then select **Create as a plugin** and check the discovered tools.
4. Start a chat, select Courtside, and ask “Use Courtside to show today's NBA scores.”

The free Render service may take time to wake up on the first request. The [health endpoint](https://courtside-mcp.onrender.com/health) reports whether the MCP process is running. Opening `/mcp` directly in a browser may return “Method not allowed.”

If the tools cannot retrieve data, the MCP service's `COURTSIDE_API_URL` must point to the deployed Courtside website, such as `https://courtside-2k26.vercel.app`. See the [official ChatGPT connection guide](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) for workspace availability and current steps.

## Checks

~~~bash
npm run lint
npm test
npm run build
npm --prefix mcp-server test
~~~

Infrastructure integration tests require the local database, Redis and applied migrations.

~~~bash
npm run test:integration
~~~

## Deployment

The web app is available at [courtside-2k26.vercel.app](https://courtside-2k26.vercel.app). The default ESPN feed requires no API key or Supabase connection.

For persistent snapshots, shared caching and scheduled updates, provide production PostgreSQL and Redis connections, run `npm run db:deploy` as a release step, and run `npm run worker` as a continuously running background service. The standalone MCP server can be deployed separately with `COURTSIDE_API_URL` pointing to the deployed web app.

The Compose configuration is intended for local development. See [backend infrastructure and deployment](docs/backend-infrastructure.md) for operations and health checks.

## Data sources and limitations

Courtside uses unofficial public ESPN endpoints for NBA data. Availability, historical coverage and prices can change. Odds may be delayed or reflect closing prices, and the default feed often contains one bookmaker. Public access does not grant redistribution rights. Review provider terms before public or commercial use.

- [NBA data provider research](docs/data-providers.md)
- [Odds provider research](docs/odds-providers.md)

## Project structure

~~~text
src/
  app/                 Next.js pages, API routes and styles
  components/          Reusable UI, NBA views and odds tools
  lib/nba/             NBA feed adapters and data services
  lib/odds/            Odds calculations and market analysis
  lib/infra/           Database, caching and operations
  workers/             Scheduled data ingestion
mcp-server/            Standalone TypeScript MCP server
prisma/                Database schema and migrations
tests/                 Application and infrastructure tests
docs/                  Architecture and provider notes
~~~
