# Courtside

Courtside is an NBA analytics workspace for scores, statistics, odds calculations, and AI application integrations through MCP.

## Phase 3 — Odds calculator

The [odds workspace](http://localhost:3000/odds) runs entirely in the browser. It includes format conversion, implied probability, parlay returns, expected value, payout, and bookmaker overround tools.

The reusable functions in `src/lib/odds/calculations.ts` accept finite values and validate their domains. Decimal odds must exceed 1, American odds must have an absolute value of at least 100, and fractional odds use positive whole numbers. Fractional conversions are approximated with a denominator of at most 1,000. Expected value uses a supplied probability between 0 and 1. Parlay multiplication assumes independent legs. Overround is the sum of implied probabilities minus 1, and no-vig probabilities use proportional normalization.

## Phase 2 — NBA dashboard

The game center and scores page use a fixed, simulated December 2026 slate. Browse dates, filter the full scoreboard, and open individual game pages for period scores. All times are displayed in Eastern Time. No live data provider is connected.

Team logo assets are served locally from `public/teams` and originate from the NBA CDN. Team names and logos belong to their respective owners.

Phase 1 established the frontend shell and visual system. Statistics and the MCP server remain planned.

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
    [section]/         Planned product area previews
    games/[id]/        Individual game details
    odds/              Standalone calculator
    scores/            Filterable daily scoreboard
    design-system/     Visual tokens and component examples
  components/          Shared application components
    nba/               Scoreboard, game cards, and fixture components
    odds/              Calculator interface
    ui/                Customized shadcn/ui primitives
  lib/                 Shared configuration and utilities
    nba/               Typed mock games and score helpers
    odds/              Pure calculation functions
~~~

## Conventions

- Keep routes and layouts in `src/app`. Prefer Server Components for static content and introduce Client Components where interaction requires them.
- Put reusable application components in `src/components` and reusable UI primitives in `src/components/ui`.
- Use Lucide for interface icons and semantic CSS variables for colours. Global tokens live in `src/app/globals.css`.
- Use TypeScript, the `@/` import alias, and descriptive kebab-case filenames.
- Keep product area definitions in `src/lib/workspace.ts` until those areas need their own domain modules.

## Product sequence

1. **Foundation** — shared layouts, responsive navigation, design tokens, and UI primitives.
2. **Dashboard** — build the schedule and game views with mock data.
3. **Odds** — tested format conversions and probability calculations.
4. **Statistics** — add team and player metrics with comparable views.
5. **MCP** — expose shared data capabilities to AI applications.

Each later phase should define its data contracts, acceptance criteria, and verification before implementation.
