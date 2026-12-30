# Courtside

Courtside is an NBA analytics workspace for scores, statistics, odds calculations, and AI application integrations through MCP.

## Phase 9 — AI basketball assistant

Open [the assistant](http://localhost:3000/assistant) to compare players, summarise games and teams, and explain trends. The assistant calls the Courtside MCP server and links to the underlying data views.

For local development, copy `.env.example` to `.env.local` and set `OPENAI_API_KEY` to your own server-side API key. Install the MCP dependencies and run the services in separate terminals.

~~~bash
npm ci
npm --prefix mcp-server ci
npm run dev
~~~

~~~bash
npm run mcp:http
~~~

The default MCP endpoint is `http://localhost:3100/mcp`. Set `COURTSIDE_MCP_URL` if it runs elsewhere. `OPENAI_MODEL` defaults to `gpt-5-mini` and can be changed to a model available to your API project. `ASSISTANT_REQUESTS_PER_MINUTE` limits assistant requests per minute across instances when Redis is configured. The assistant is unavailable until the key and MCP service are configured.

OpenAI API usage is billed separately from ChatGPT. Questions and retrieved statistics are sent to OpenAI when you submit. Check your API project’s billing settings before use. The included Compose app profile runs the web and MCP services together with PostgreSQL, Redis and the worker using `docker compose --profile app up --build`. Pass the API key through the environment or a local Compose `.env` file.

Run `npm run test:assistant` for the assistant tests and `npm --prefix mcp-server test` for MCP transport tests. Model responses in automated tests are simulated and do not require a paid API key.

## Phase 8 — MCP server

The independently deployable [TypeScript MCP server](mcp-server/README.md) exposes eight NBA tools, resources and prompts over stdio and Streamable HTTP. It reads from the Courtside API. Build and test it in `mcp-server` using `npm ci`, `npm run build` and `npm test`.

## Phase 7 — Backend infrastructure

Courtside now supports PostgreSQL with Prisma, Redis-backed caching and request limits, and a separate BullMQ worker for scheduled updates. Health, metrics, structured logs, migrations, and local Docker Compose services are included. The public app does not currently require accounts.

See [backend infrastructure and deployment](docs/backend-infrastructure.md) for setup, monitoring, and verification. Without database and Redis configuration, the app can still run with process-local caching. Production readiness requires both services and the worker.

## Phase 6 — Market dashboard

Open [Market dashboard](http://localhost:3000/markets) from the odds calculator to compare available NBA moneylines, spreads and totals. Each complete market shows implied and proportionally normalized no-vig probabilities and bookmaker overround. Enter an independent probability to calculate the edge and expected return per unit staked.

The default ESPN feed requires no key and refreshes every two minutes while visible. It generally supplies one bookmaker. Optional multi-book comparison uses The Odds API with a free account key set as `ODDS_API_KEY` in `.env.local` or the server environment. The provider currently lists 500 free monthly credits. Requests are manual and cached for 15 minutes. See [odds provider research and setup](docs/odds-providers.md) for costs, coverage and limitations.

## Phase 5 — Basketball analytics

Open [Analytics](http://localhost:3000/analytics) to compare two teams across season production and shooting metrics. Open a player from [Statistics](http://localhost:3000/statistics) or a game box score to explore their profile, recent points, rebounds and assists trends, shooting percentages, and historical game logs. The season selector covers the current season and six previous seasons where ESPN supplies data. Regular season, postseason, and preseason logs are separated when available.

Game details include a shot chart with team and player filters. ESPN play coordinates are undocumented, so the chart uses the convention described in [SportsDataverse’s shot analysis](https://js.sportsdataverse.org/docs/tutorials/nba-pbp-shots). Attempts without valid coordinates or beyond half court are excluded. Shooting percentages in profile summaries are calculated from total makes and attempts in the selected game log. Missing data is shown as unavailable.

The player profile, log, and shot data use the same free unofficial ESPN feeds and caching layer as Phase 4. Availability and historical coverage can vary. No paid API key is required.

## Phase 4 — NBA data integration

The game center, scores, standings, team statistics, player statistics, and game box scores now use ESPN’s public NBA JSON feeds. No API key, paid subscription, or credential setup is required for this integration. The endpoints are unofficial and have no guaranteed availability or usage rights for redistribution. See [provider research](docs/data-providers.md) for limitations and alternatives.

The server adapter caches responses, coalesces concurrent requests, limits upstream requests per process, and respects `Retry-After` on HTTP 429. It can serve explicitly marked stale data during temporary failures. The browser refreshes today’s scoreboard and game details every minute while visible. Cache and rate-limit state are process-local.

## Phase 3 — Odds calculator

The [odds workspace](http://localhost:3000/odds) runs entirely in the browser. It includes format conversion, implied probability, parlay returns, expected value, payout, and bookmaker overround tools.

The reusable functions in `src/lib/odds/calculations.ts` accept finite values and validate their domains. Decimal odds must exceed 1, American odds must have an absolute value of at least 100, and fractional odds use positive whole numbers. Fractional conversions are approximated with a denominator of at most 1,000. Expected value uses a supplied probability between 0 and 1. Parlay multiplication assumes independent legs. Overround is the sum of implied probabilities minus 1, and no-vig probabilities use proportional normalization.

## Phase 2 — NBA dashboard

Browse dates, filter the full scoreboard, and open individual game pages for period scores. All times are displayed in Eastern Time. Phase 4 replaced the original simulated slate with the public feed.

Team logo assets are served locally from `public/teams` and originate from the NBA CDN. Team names and logos belong to their respective owners.

Phase 1 established the frontend shell and visual system. Phase 8 adds the standalone MCP server.

## Getting started

Use Node.js 22.12 or newer and npm. The test command uses Node’s TypeScript stripping support.

~~~bash
npm install
npm run dev
~~~

Open [http://localhost:3000](http://localhost:3000). The design system is available at [http://localhost:3000/design-system](http://localhost:3000/design-system).

## Project checks

~~~bash
npm run lint
npm test
npm run build
~~~

## Project structure

~~~text
src/
  app/                 Next.js routes, root layout, and global styles
    developers/        MCP tools and setup guide
    games/[id]/        Individual game details
    api/nba/           NBA data route
    standings/         Conference standings
    statistics/        Team and player statistics
    odds/              Standalone calculator
    scores/            Filterable daily scoreboard
    design-system/     Visual tokens and component examples
  components/          Shared application components
    nba/               Scoreboard, game cards, and fixture components
    odds/              Calculator interface
    ui/                Customized shadcn/ui primitives
  lib/                 Shared configuration and utilities
    nba/               Data service, ESPN adapters, and shared types
    odds/              Pure calculation functions
mcp-server/            Independently deployable TypeScript MCP server
~~~

## Conventions

- Keep routes and layouts in `src/app`. Prefer Server Components for static content and introduce Client Components where interaction requires them.
- Put reusable application components in `src/components` and reusable UI primitives in `src/components/ui`.
- Use Lucide for interface icons and semantic CSS variables for colours. Global tokens live in `src/app/globals.css`.
- Use TypeScript, the `@/` import alias, and descriptive kebab-case filenames.
- Keep navigation definitions in `src/lib/workspace.ts`.

## Product sequence

1. **Foundation** — shared layouts, responsive navigation, design tokens, and UI primitives.
2. **Dashboard** — build the schedule and game views with mock data.
3. **Odds** — tested format conversions and probability calculations.
4. **NBA integration** — connect scores, standings, and team and player statistics to the free public feed.
5. **Analytics** — player profiles, historical logs, trends, team comparisons, and game shot charts.
6. **Odds data** — compare available markets and calculate implied probabilities.
7. **Infrastructure** — PostgreSQL, Redis, scheduled updates, and observability.
8. **MCP** — expose shared data capabilities to AI applications through a standalone server.

Each later phase should define its data contracts, acceptance criteria, and verification before implementation.
